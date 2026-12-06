import subprocess
import wave
from datetime import UTC, datetime
from io import BytesIO
from typing import cast
from uuid import UUID

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ValidationError
from sqlalchemy import Engine
from sqlalchemy.dialects.postgresql import insert
from starlette.concurrency import run_in_threadpool

from app.core.config import Settings
from app.core.database import Database
from app.core.security import Owner
from app.modules.voice.models import VoiceUsage

router = APIRouter(prefix="/voice", tags=["voice"])
max_audio_bytes = 2 * 1024 * 1024
sample_rate = 16000
clip_seconds = 30
audio_formats = {
    "audio/webm": "matroska",
    "video/webm": "matroska",
    "audio/mp4": "mov",
    "video/mp4": "mov",
    "audio/x-m4a": "mov",
}


class Transcript(BaseModel):
    text: str


class VoiceStatus(BaseModel):
    enabled: bool


def normalize_audio(data: bytes, demuxer: str) -> bytes:
    try:
        result = subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-hide_banner",
                "-loglevel",
                "error",
                "-protocol_whitelist",
                "pipe",
                "-threads",
                "1",
                "-f",
                demuxer,
                "-i",
                "pipe:0",
                "-map",
                "0:a:0",
                "-t",
                str(clip_seconds),
                "-ac",
                "1",
                "-ar",
                str(sample_rate),
                "-f",
                "s16le",
                "pipe:1",
            ],
            input=data,
            capture_output=True,
            timeout=8,
            check=True,
        )
    except FileNotFoundError as error:
        raise HTTPException(503, "Audio processing is unavailable") from error
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
        raise HTTPException(422, "Could not read this recording") from error
    pcm = result.stdout[: sample_rate * 2 * clip_seconds]
    if not pcm or pcm.count(b"\x00") == len(pcm):
        raise HTTPException(422, "No speech was detected")
    output = BytesIO()
    with wave.open(output, "wb") as wav:
        wav.setparams((1, 2, sample_rate, 0, "NONE", "not compressed"))
        wav.writeframes(pcm)
    return output.getvalue()


def reserve_clip(engine: Engine, owner: UUID, limit: int) -> None:
    month = datetime.now(UTC).date().replace(day=1)
    statement = insert(VoiceUsage).values(owner_id=owner, month=month, clips=1)
    update = statement.on_conflict_do_update(
        index_elements=["owner_id", "month"],
        set_={"clips": VoiceUsage.clips + 1},
        where=VoiceUsage.clips < limit,
    ).returning(VoiceUsage.clips)
    with engine.begin() as connection:
        if connection.execute(update).scalar_one_or_none() is None:
            raise HTTPException(429, "Monthly voice limit reached. You can still type a task.")


async def transcribe_audio(audio: bytes, api_key: str) -> Transcript:
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(25.0, connect=5.0)) as client:
            response = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {api_key}"},
                data={"model": "gpt-transcribe"},
                files={"file": ("task.wav", audio, "audio/wav")},
            )
            response.raise_for_status()
        transcript = Transcript.model_validate_json(response.content)
    except (httpx.HTTPError, ValidationError) as error:
        raise HTTPException(502, "Transcription failed. Try again or type your task.") from error
    text = " ".join(transcript.text.split())
    if not text:
        raise HTTPException(422, "No speech was detected")
    return Transcript(text=text)


@router.get("/status", operation_id="getVoiceStatus")
def voice_status(request: Request, _owner: Owner) -> VoiceStatus:
    settings = cast(Settings, request.app.state.settings)
    return VoiceStatus(enabled=settings.openai_api_key is not None)


@router.post(
    "/transcribe",
    operation_id="transcribeVoice",
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                media: {"schema": {"type": "string", "format": "binary"}}
                for media in audio_formats
            },
        }
    },
)
async def transcribe(request: Request, owner: Owner, engine: Database) -> Transcript:
    settings = cast(Settings, request.app.state.settings)
    api_key = settings.openai_api_key
    if api_key is None:
        raise HTTPException(503, "Voice capture is unavailable")
    media_type = request.headers.get("content-type", "").partition(";")[0].lower().strip()
    demuxer = audio_formats.get(media_type)
    if demuxer is None:
        raise HTTPException(415, "Use a WebM or MP4 audio recording")
    audio = bytearray()
    async for chunk in request.stream():
        if len(audio) + len(chunk) > max_audio_bytes:
            raise HTTPException(413, "Recording exceeds the 2 MB limit")
        audio.extend(chunk)
    if not audio:
        raise HTTPException(422, "Recording is empty")
    normalized = await run_in_threadpool(normalize_audio, bytes(audio), demuxer)
    await run_in_threadpool(reserve_clip, engine, owner, settings.voice_monthly_clips)
    return await transcribe_audio(normalized, api_key.get_secret_value())
