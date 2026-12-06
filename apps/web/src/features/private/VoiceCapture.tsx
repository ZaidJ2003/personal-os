import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/button";
import { transcribe, type GetToken } from "./client";

const maxDuration = 30_000;
const supportedTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"];

export function VoiceCapture({ getToken, onTranscript }: {
  getToken: GetToken;
  onTranscript: (text: string) => void;
}) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const operation = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [state, setState] = useState<"idle" | "requesting" | "recording" | "transcribing">("idle");
  const [problem, setProblem] = useState("");
  const [draft, setDraft] = useState("");
  const recordingSupported = typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => () => {
    operation.current?.abort();
    window.clearTimeout(timer.current);
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recorder?.stream.getTracks().forEach((track) => track.stop());
  }, []);

  async function start() {
    if (state !== "idle") return;
    setProblem("");
    setDraft("");
    setState("requesting");
    const controller = new AbortController();
    operation.current = controller;
    let stream: MediaStream | undefined;
    try {
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) throw new Error("This browser cannot record a supported audio format.");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (controller.signal.aborted) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64_000 });
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        controller.abort();
        window.clearTimeout(timer.current);
        recorder.stream.getTracks().forEach((track) => track.stop());
        setProblem("The recording was interrupted. Try again or type your task.");
        setState("idle");
      };
      recorder.onstop = () => {
        window.clearTimeout(timer.current);
        recorder.stream.getTracks().forEach((track) => track.stop());
        if (controller.signal.aborted) return;
        setState("transcribing");
        const audio = new Blob(chunks, { type: recorder.mimeType || mimeType });
        void transcribe(getToken, audio, AbortSignal.any([controller.signal, AbortSignal.timeout(45_000)]))
          .then((text) => {
            if (!controller.signal.aborted) setDraft(text);
          })
          .catch((error: unknown) => {
            if (!controller.signal.aborted) {
              setProblem(error instanceof Error ? error.message : "Transcription failed. Try typing instead.");
            }
          })
          .finally(() => {
            if (!controller.signal.aborted) setState("idle");
          });
      };
      recorder.start();
      setState("recording");
      timer.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, maxDuration);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (controller.signal.aborted) return;
      setProblem(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Microphone access was denied. Allow it in your browser or type your task."
        : "The microphone is unavailable. You can still type or use keyboard dictation.");
      setState("idle");
    }
  }

  if (!recordingSupported) return null;

  return (
    <div className="voice-capture">
      <Button
        className="voice-button"
        variant="outline"
        disabled={state === "requesting" || state === "transcribing"}
        onClick={() => state === "recording" ? recorderRef.current?.stop() : void start()}
      >
        {state === "recording" ? <Square size={16} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
        {state === "recording" ? "Stop recording" : "Record task"}
      </Button>
      <span className="voice-help" aria-live="polite">
        {state === "recording" ? "Recording · up to 30 seconds" :
          state === "requesting" ? "Waiting for microphone…" :
          state === "transcribing" ? "Transcribing…" : "Recordings are sent to OpenAI for transcription."}
      </span>
      {problem && <p className="voice-feedback" role="alert">{problem}</p>}
      {draft && <div className="voice-draft">
        <p>{draft}</p>
        <Button variant="outline" onClick={() => { onTranscript(draft); setDraft(""); }}>Use transcript</Button>
        <Button variant="ghost" onClick={() => setDraft("")}>Discard</Button>
      </div>}
    </div>
  );
}
