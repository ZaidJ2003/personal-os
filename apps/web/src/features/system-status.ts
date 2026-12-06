import { createPersonalOsClient } from "@personal-os/api-client";
import { useQuery } from "@tanstack/react-query";

const api = createPersonalOsClient(
  import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000",
  (request) => fetch(request),
);

async function getSystemStatus(signal: AbortSignal) {
  const health = await api.GET("/health", { signal });
  if (health.data?.status !== "ok") throw new Error("API unavailable");

  try {
    const readiness = await api.GET("/ready", { signal });
    return readiness.data?.status === "ready" ? "ready" : "database-unavailable";
  } catch {
    return "database-unavailable";
  }
}

export function useSystemStatus() {
  return useQuery({
    queryKey: ["system-status"],
    queryFn: ({ signal }) => getSystemStatus(AbortSignal.any([signal, AbortSignal.timeout(7000)])),
    retry: false,
    staleTime: 30_000,
  });
}
