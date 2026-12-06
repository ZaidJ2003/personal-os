import { createPersonalOsClient, type components } from "@personal-os/api-client";

export type Task = components["schemas"]["TaskRead"];
export type TaskPatch = components["schemas"]["TaskPatch"];
export type CreateTask = components["schemas"]["TaskCreate"];
export type GetToken = () => Promise<string | null>;

const baseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const api = createPersonalOsClient(baseUrl, (request) => fetch(request));

async function authorization(getToken: GetToken) {
  const token = await getToken();
  if (!token) throw new Error("Your session ended. Sign in and try again.");
  return { Authorization: `Bearer ${token}` };
}

function message(status: number) {
  if (status === 401) return "Your session ended. Sign in and try again.";
  if (status === 403) return "This account has not been invited.";
  if (status === 429) return "Monthly voice limit reached. You can still type a task.";
  if (status === 413) return "The recording is too large. Try a shorter clip.";
  if (status === 422) return "No usable speech was found. Try another clip or type your task.";
  return "Personal OS could not finish that request. Try again.";
}

export async function listTasks(getToken: GetToken, signal: AbortSignal) {
  const result = await api.GET("/tasks", { headers: await authorization(getToken), signal });
  if (!result.data) throw new Error(message(result.response.status));
  return result.data;
}

export async function createTask(getToken: GetToken, task: CreateTask) {
  const result = await api.POST("/tasks", { headers: await authorization(getToken), body: task });
  if (!result.data) throw new Error(message(result.response.status));
  return result.data;
}

export async function updateTask(getToken: GetToken, id: string, changes: TaskPatch) {
  const result = await api.PATCH("/tasks/{task_id}", {
    params: { path: { task_id: id } }, headers: await authorization(getToken), body: changes,
  });
  if (!result.data) throw new Error(message(result.response.status));
  return result.data;
}

export async function voiceEnabled(getToken: GetToken, signal: AbortSignal) {
  const result = await api.GET("/voice/status", { headers: await authorization(getToken), signal });
  return result.data?.enabled ?? false;
}

export async function transcribe(getToken: GetToken, audio: Blob, signal: AbortSignal) {
  const response = await fetch(`${baseUrl}/voice/transcribe`, {
    method: "POST",
    headers: { ...await authorization(getToken), "Content-Type": audio.type },
    body: audio,
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(message(response.status));
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || !("text" in data) || typeof data.text !== "string") {
    throw new Error("The transcript was unreadable. Try again or type your task.");
  }
  return data.text;
}

export function localDate(date: Date) {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
