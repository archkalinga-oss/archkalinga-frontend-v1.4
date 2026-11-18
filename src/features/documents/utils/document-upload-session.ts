import { outcomeIsUnknown } from "@/shared/api/request-outcome";
export type DocumentUploadAttempt = {
  file: File;
  key: string;
  status: "pending" | "uncertain" | "failed";
  message?: string;
};
/** Owned by one app store. Files survive projection refreshes, never sign-out. */
export class DocumentUploadSession {
  private attempts = new Map<string, DocumentUploadAttempt>();
  private listeners = new Set<() => void>();
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  read = (id: string) => this.attempts.get(id);
  private notify() {
    for (const listener of this.listeners) listener();
  }
  begin(id: string, file: File) {
    const existing = this.read(id);
    if (existing?.status === "pending") return undefined;
    const attempt: DocumentUploadAttempt = {
      file,
      key: crypto.randomUUID(),
      ...(existing?.status === "uncertain" ? existing : {}),
      status: "pending",
    };
    this.attempts.set(id, attempt);
    this.notify();
    return attempt;
  }
  finish(id: string, key: string, error?: unknown) {
    const current = this.read(id);
    if (current?.key !== key) return;
    if (error === undefined) this.attempts.delete(id);
    else
      this.attempts.set(id, {
        ...current,
        status: outcomeIsUnknown(error) ? "uncertain" : "failed",
        message:
          typeof error === "object" && error !== null && "message" in error
            ? String(error.message)
            : "Upload failed",
      });
    this.notify();
  }
  clear() {
    this.attempts.clear();
    this.notify();
  }
}
