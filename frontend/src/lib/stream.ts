import type { QuerySource } from "../types";

interface SSECallbacks {
  onSources?: (sources: QuerySource[]) => void;
  onToken?: (token: string) => void;
  onDone?: () => void;
  onError?: (error: string) => void;
}

export async function readSSE(
  response: Response,
  callbacks: SSECallbacks,
): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError?.("No readable stream in response");
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;

        const data = line.slice(6).trim();

        if (data === "[DONE]") {
          callbacks.onDone?.();
          return;
        }

        try {
          const parsed = JSON.parse(data);

          if (parsed.sources) {
            callbacks.onSources?.(parsed.sources);
          } else if (parsed.token !== undefined) {
            callbacks.onToken?.(parsed.token);
          } else if (parsed.error) {
            callbacks.onError?.(parsed.error);
          }
        } catch {
          // If not JSON, treat as raw token
          callbacks.onToken?.(data);
        }
      }
    }

    // Process remaining buffer
    if (buffer.startsWith("data: ")) {
      const data = buffer.slice(6).trim();
      if (data && data !== "[DONE]") {
        callbacks.onToken?.(data);
      }
    }

    callbacks.onDone?.();
  } catch (err) {
    callbacks.onError?.(err instanceof Error ? err.message : "Stream error");
  } finally {
    reader.releaseLock();
  }
}
