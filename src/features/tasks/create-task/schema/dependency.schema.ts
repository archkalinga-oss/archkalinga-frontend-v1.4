import { z } from "zod";
import type { TaskBundleInput } from "../../api/task-bundle-api";

export type DependencyDraft =
  | {
      kind: "checklist";
      index?: number;
      value: TaskBundleInput["dependencies"][number];
    }
  | {
      kind: "task";
      index?: number;
      value: TaskBundleInput["taskDependencies"][number];
    };

/** Validate the focused form only; final collection membership is still checked at preparation. */
export function dependencySchema(items: TaskBundleInput["checklists"]) {
  return z.custom<DependencyDraft>().superRefine((draft, context) => {
    if (
      draft.kind === "checklist" &&
      (!items.some((item) => item.localId === draft.value.predecessor) ||
        !items.some((item) => item.localId === draft.value.successor) ||
        draft.value.predecessor === draft.value.successor)
    ) {
      context.addIssue({
        code: "custom",
        message: "Choose two different checklist items.",
      });
      return;
    }
    if (draft.kind === "task" && !draft.value.predecessorTaskId) {
      context.addIssue({
        code: "custom",
        message: "Choose a predecessor task.",
      });
      return;
    }
    if (
      !Number.isFinite(draft.value.lagDays) ||
      Math.abs(draft.value.lagDays) > 10000
    ) {
      context.addIssue({
        code: "custom",
        message: "Enter a lag between -10,000 and 10,000 days.",
      });
      return;
    }
    if (draft.kind === "task" && !Number.isInteger(draft.value.lagDays))
      context.addIssue({
        code: "custom",
        message: "Task dependency lag must be a whole number of days.",
      });
  });
}
