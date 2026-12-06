import os
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import jwt
import pytest
from alembic import command
from alembic.config import Config
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import ASGITransport, AsyncClient
from pydantic import SecretStr

from app.core.config import Settings
from app.main import create_app
from app.modules.voice import routes as voice

issuer = "https://clerk.example.test"
origin = "https://work.example.test"


@pytest.fixture(scope="module")
def signing_key() -> rsa.RSAPrivateKey:
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


def make_settings(signing_key: rsa.RSAPrivateKey) -> Settings:
    pem = signing_key.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    )
    return Settings(
        database_url=None,
        clerk_issuer=issuer,
        clerk_jwt_key=pem.decode(),
        cors_origins=[origin],
        clerk_allowed_subjects=["user_first", "user_second"],
        voice_monthly_clips=1,
    )


def token(signing_key: rsa.RSAPrivateKey, subject: str, **overrides: object) -> dict[str, str]:
    now = datetime.now(UTC)
    claims = {
        "iss": issuer,
        "sub": subject,
        "azp": origin,
        "sid": "sess_sample",
        "iat": now,
        "nbf": now,
        "exp": now + timedelta(minutes=1),
        **overrides,
    }
    return {"Authorization": f"Bearer {jwt.encode(claims, signing_key, algorithm='RS256')}"}


@pytest.mark.anyio
async def test_private_routes_reject_untrusted_sessions(signing_key: rsa.RSAPrivateKey) -> None:
    api = create_app(make_settings(signing_key))
    async with AsyncClient(transport=ASGITransport(app=api), base_url="http://test") as client:
        guest = await client.get("/tasks")
        assert guest.status_code == 401
        assert guest.headers["cache-control"] == "no-store"

        for headers in (
            token(signing_key, "user_first", azp="https://other.example.test"),
            token(signing_key, "user_first", iss="https://other.example.test"),
            token(signing_key, "user_first", exp=datetime.now(UTC) - timedelta(hours=1)),
            token(signing_key, "user_first", sts="pending"),
            token(signing_key, "user_first", aud="elsewhere"),
            token(rsa.generate_private_key(public_exponent=65537, key_size=2048), "user_first"),
        ):
            assert (await client.get("/tasks", headers=headers)).status_code == 401

        assert (
            await client.get("/tasks", headers=token(signing_key, "user_other"))
        ).status_code == 403
        status = await client.get("/voice/status", headers=token(signing_key, "user_first"))
        assert status.json() == {"enabled": False}


@pytest.mark.integration
@pytest.mark.anyio
async def test_task_isolation_retries_and_voice_quota(
    signing_key: rsa.RSAPrivateKey,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    url = os.environ.get("PERSONAL_OS_TEST_DATABASE_URL")
    if not url:
        pytest.skip("Set PERSONAL_OS_TEST_DATABASE_URL to a disposable test database")
    settings = make_settings(signing_key)
    settings.database_url = SecretStr(url)
    assert settings.sqlalchemy_url().split("?", 1)[0].endswith("_test")
    settings.openai_api_key = SecretStr("test-only")
    settings.clerk_allowed_subjects = [f"user_{uuid4()}", f"user_{uuid4()}"]
    first, second = (token(signing_key, subject) for subject in settings.clerk_allowed_subjects)
    monkeypatch.setenv("PERSONAL_OS_DATABASE_URL", url)
    command.upgrade(Config(str(Path(__file__).resolve().parents[1] / "alembic.ini")), "head")

    def normalize(data: bytes, demuxer: str) -> bytes:
        assert data == b"fake audio" and demuxer == "matroska"
        return b"fake wav"

    async def transcript(data: bytes, key: str) -> voice.Transcript:
        assert data == b"fake wav" and key == "test-only"
        return voice.Transcript(text="Pick up a book")

    monkeypatch.setattr(voice, "normalize_audio", normalize)
    monkeypatch.setattr(voice, "transcribe_audio", transcript)
    api = create_app(settings)
    async with (
        api.router.lifespan_context(api),
        AsyncClient(transport=ASGITransport(app=api), base_url="http://test") as client,
    ):
        task_id = str(uuid4())
        body = {"id": task_id, "title": "  Read a chapter  "}
        one = await client.post("/tasks", headers=first, json=body)
        assert one.status_code == 200
        assert one.json()["title"] == "Read a chapter"
        two = await client.post("/tasks", headers=first, json={**body, "title": "Duplicate retry"})
        assert two.json() == one.json()
        assert len((await client.get("/tasks", headers=first)).json()) == 1
        assert (await client.get("/tasks", headers=second)).json() == []
        path = f"/tasks/{task_id}"
        assert (
            await client.patch(path, headers=second, json={"completed": True})
        ).status_code == 404
        planned = await client.patch(path, headers=first, json={"planned_for": "2026-12-06"})
        assert planned.json()["planned_for"] == "2026-12-06"
        done = await client.patch(path, headers=first, json={"completed": True})
        assert done.json()["completed"] is True and done.json()["planned_for"] == "2026-12-06"
        assert (await client.patch(path, headers=first, json={"title": None})).status_code == 422

        audio_headers = {**first, "Content-Type": "audio/webm"}
        bad = await client.post("/voice/transcribe", headers=first, content=b"fake audio")
        assert bad.status_code == 415
        large = await client.post(
            "/voice/transcribe", headers=audio_headers, content=b"x" * (voice.max_audio_bytes + 1)
        )
        assert large.status_code == 413
        spoken = await client.post(
            "/voice/transcribe", headers=audio_headers, content=b"fake audio"
        )
        assert spoken.json() == {"text": "Pick up a book"}
        assert len((await client.get("/tasks", headers=first)).json()) == 1
        over = await client.post("/voice/transcribe", headers=audio_headers, content=b"fake audio")
        assert over.status_code == 429
