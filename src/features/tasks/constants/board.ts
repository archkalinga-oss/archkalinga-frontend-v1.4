import type { BoardFilters } from "../interfaces/board-filters";
import type { ChecklistCommand } from "../interfaces/task-types";
export const clearFilters: BoardFilters = {
  filter: "",
  stage: "",
  task: "",
  mine: false,
  review: false,
};
export const actionLabels: Partial<Record<ChecklistCommand["action"], string>> =
  {
    SUBMIT: "Submit for review",
    ACCEPT: "Accept and mark done",
    WITHDRAW: "Withdraw submission",
    REJECT: "Request changes",
    REOPEN: "Reopen checklist",
  };
