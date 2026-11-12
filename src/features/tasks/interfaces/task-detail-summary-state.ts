import type { TaskDetailSummary } from "@/features/tasks/interfaces/task-detail-summary";
export type DetailFactsState = {
  entries: Record<string, TaskDetailSummary>;
  requests: Record<string, string>;
  version: number;
};
