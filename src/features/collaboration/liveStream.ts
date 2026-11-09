import { z } from "zod";

const envelope = z.discriminatedUnion("kind", [
  z.object({
    version: z.literal(1),
    eventId: z.string(),
    kind: z.literal("RECONCILE"),
    scope: z.literal("AUTHORIZED_VIEWS_AND_INBOX"),
    clearUnauthorizedViews: z.literal(true),
    refetchOnReconnect: z.literal(true),
  }),
  z.object({
    version: z.literal(1),
    eventId: z.string(),
    kind: z.enum(["SESSION_ENDED", "RECONNECT_REQUIRED"]),
    scope: z.literal("ALL_CACHED_VIEWS"),
    clear: z.literal(true),
  }),
]);
/** SSE data can span chunks/lines; never put a bearer token into a URL. */
export async function readLiveStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (kind: "RECONCILE" | "SESSION_ENDED" | "RECONNECT_REQUIRED") => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      if (buffer.length > 65536) throw new Error("Unexpected live event size");
      let end: number;
      while ((end = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const frame = buffer.slice(0, end);
        const separator = buffer.slice(end).match(/^\r?\n\r?\n/)![0];
        buffer = buffer.slice(end + separator.length);
        const data = frame
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (data) onEvent(envelope.parse(JSON.parse(data)).kind);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
