import type { LiveEventKind } from "../enums/live-event-kind";
import { liveEventSchema } from "../schemas/live-event.schema";

/** SSE data can span chunks/lines; never put a bearer token into a URL. */
export async function readLiveStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (kind: LiveEventKind) => void,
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
        if (data) onEvent(liveEventSchema.parse(JSON.parse(data)).kind);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
