import type {
  ChecklistItem,
  QueryState,
  TaskSummary,
} from "@/features/tasks/interfaces/task-types";
export type TaskState = {
  /** View preferences survive project navigation, but never sign-out. */
  mindmapExpandedByProject: Record<string, string[]>;
  choices: Record<number, QueryState>;
  history: import("@/shared/api/schema").components["schemas"]["ChecklistController_history"];
  historyRequest?: string;
  historyItemId?: string;
  historyLoading: boolean;
  historyError?: string;
  submissionRequest?: string;
  submissionDetails?: import("@/shared/api/schema").components["schemas"]["ChecklistController_historyPage"];
  memberRequest?: string;
  memberError?: string;
  members:
    | import("@/shared/api/schema").components["schemas"]["ProjectsMembersController_assignmentMembers"]
    | null;
  entities: Record<string, TaskSummary>;
  checklists: Record<string, ChecklistItem>;
  taskChecklistIds: Record<string, string[]>;
  tree: QueryState;
  board: QueryState;
  detailRequests: Record<string, string>;
  detailLoading: Record<string, boolean>;
  detailErrors: Record<string, string | undefined>;
  mutationRequest?: string;
  saving: boolean;
  error?: string;
  notice?: string;
  version: number;
};
