import type { Dispatch, SetStateAction } from "react";
import type { UseFormReturn } from "react-hook-form";
import type {
  TaskBundleInput,
  TaskBundleLimits,
  TaskBundleUpload,
} from "../api/task-bundle-api";
import type { TaskFormSnapshot } from "../api/task-form-adapter";
import type { DependencyDraft } from "../schemas/dependency.schema";
import type { TaskFormValues } from "../schemas/task-form.schema";
type Setter<T> = Dispatch<SetStateAction<T>>;
export type TaskFormStepDraft = {
  task: TaskBundleInput["task"];
  setTask: Setter<TaskBundleInput["task"]>;
  checklists: TaskBundleInput["checklists"];
  setChecklists: Setter<TaskBundleInput["checklists"]>;
  dependencies: TaskBundleInput["dependencies"];
  setDependencies: Setter<TaskBundleInput["dependencies"]>;
  taskDependencies: TaskBundleInput["taskDependencies"];
  setTaskDependencies: Setter<TaskBundleInput["taskDependencies"]>;
  starters: TaskBundleInput["starterDocuments"];
  setStarters: Setter<TaskBundleInput["starterDocuments"]>;
  files: TaskBundleUpload[];
  setFiles: Setter<TaskBundleUpload[]>;
  setChecklistDraft: Setter<TaskBundleInput["checklists"][number] | null>;
  setDependencyDraft: Setter<DependencyDraft | null>;
};
export type TaskFormStepsProps = {
  projectId: string;
  taskId?: string;
  step: number;
  setStep: (step: number) => void;
  command: { isSubmissionBlocked: boolean };
  form: UseFormReturn<TaskFormValues>;
  draft: TaskFormStepDraft;
  limits: TaskBundleLimits;
  snapshot: TaskFormSnapshot | undefined;
};
