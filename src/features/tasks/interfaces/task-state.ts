import type {
  ChecklistItem,
  QueryState,
  TaskSummary,
} from "@/features/tasks/interfaces/task-types";
export type TaskState = {
  /** View preferences survive project navigation, but never sign-out. */
  mindmapExpandedByProject: Record<string, string[]>;
  choices: Record<string, QueryState>;
  history: import("@/shared/api/schema").components["schemas"]["ChecklistController_history"];
  historyRequest?: string;
  historyItemId?: string;
  historyLoading: boolean;
  historyHasMore: boolean;
  historyError?: string;
  submissionRequest?: string;
  submissionTarget?: string;
  submissionError?: string;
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
  detailDenied: Record<string, boolean | undefined>;
  mutationRequest?: string;
  saving: boolean;
  error?: string;
  notice?: string;
  version: number;
};
