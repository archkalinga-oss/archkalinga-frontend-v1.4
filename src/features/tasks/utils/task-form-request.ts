import type { TaskBundleInput, TaskBundleUpload } from "../api/task-bundle-api";
import type { TaskFormEdit } from "../api/task-form-adapter";
import type { TaskFormRequest } from "../interfaces/task-form-command";

/** Reuse the exact write intent when unchanged; a changed payload or file gets a new key. */
export function prepareTaskFormRequest(
  previous: TaskFormRequest | undefined,
  input: TaskBundleInput | TaskFormEdit,
  files: TaskBundleUpload[],
): TaskFormRequest {
  const signature = JSON.stringify(input);
  const sameFiles =
    previous?.files.length === files.length &&
    files.every((upload, index) => upload.file === previous.files[index]?.file);
  if (previous?.signature === signature && sameFiles) return previous;
  return {
    input: { ...structuredClone(input), idempotencyKey: crypto.randomUUID() },
    files: [...files],
    signature,
  };
}
