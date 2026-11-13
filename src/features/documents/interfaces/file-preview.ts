/** UI preview content derived from authenticated bytes; this is not a document API response. */
export type FilePreview =
  | { kind: "text"; text: string; url: null }
  | { kind: "image" | "pdf"; text: null; url: string }
  | { kind: "unsupported"; text: null; url: null };
