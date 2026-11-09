import type { components, operations } from "@/shared/api/schema";
export type TaskDetail = components["schemas"]["WorkController_detail"];
type Views = components["schemas"]["CollaborationController_view"];
export type TreeTask = Extract<
  Views,
  { items: { parent: unknown }[] }
>["items"][number];
export type BoardItem = Extract<Views, { cardKind: string }>["items"][number];
export type Task = Partial<Omit<TaskDetail, "checklist" | "children">> &
  Pick<TreeTask, "id" | "title"> &
  Partial<Pick<TaskDetail, "children">> &
  Partial<Pick<BoardItem["task"], "assigneeUserIds">> &
  Partial<Pick<TreeTask, "assignees" | "reportee" | "startDate" | "endDate">>;
export type Checklist = Omit<TaskDetail["checklist"][number], "progress">;
export type ChecklistCommand =
  operations["WorkController_workflow"]["requestBody"]["content"]["application/json"];
export type TaskEdit =
  operations["WorkController_edit"]["requestBody"]["content"]["application/json"];
export type QueryState = {
  ids: string[];
  requestId?: string;
  loading: boolean;
  error?: string;
  hasMore: boolean;
  nextOffset: number | null;
  total?: number;
};
