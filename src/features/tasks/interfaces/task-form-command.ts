import type { TaskBundleInput, TaskBundleUpload } from "../api/task-bundle-api";
import type { TaskFormEdit } from "../api/task-form-adapter";
export type TaskFormRequest = {
  input: TaskBundleInput | TaskFormEdit;
  files: TaskBundleUpload[];
  signature: string;
};
