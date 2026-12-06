import type { components, operations } from "@/shared/api/schema";
export type TaskDetail = components["schemas"]["WorkController_detail"];
type Views = components["schemas"]["CollaborationController_view"];
export type TaskTreeItem = Extract<
  Views,
  { items: { parent: unknown }[] }
>["items"][number];
export type ChecklistBoardItem = Extract<
  Views,
  { cardKind: string }
>["items"][number];
/** Shared cache entry: list and board responses populate only part of the task details.
 * Use TaskDetail for a complete server response; missing summary fields are intentional. */
export type TaskSummary = Partial<Omit<TaskDetail, "checklist" | "children">> &
  Pick<TaskTreeItem, "id" | "title"> &
  Partial<Pick<TaskDetail, "children">> &
  Partial<Pick<ChecklistBoardItem["task"], "assigneeUserIds">> &
  Partial<
    Pick<TaskTreeItem, "assignees" | "reportee" | "startDate" | "endDate">
  >;
export type ChecklistItem = TaskDetail["checklist"][number];
export type ChecklistCommand =
  operations["WorkController_workflow"]["requestBody"]["content"]["application/json"];
export type TaskEdit =
  operations["WorkController_edit"]["requestBody"]["content"]["application/json"];
export type QueryState = {
  requestKey?: string;
  ids: string[];
  requestId?: string;
  loading: boolean;
  error?: string;
  hasMore: boolean;
  nextOffset: number | null;
  total?: number;
};
