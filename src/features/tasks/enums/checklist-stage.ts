export const ChecklistStage = {
  Todo: "TODO",
  InProgress: "IN_PROGRESS",
  InReview: "IN_REVIEW",
  Done: "DONE",
} as const;
export type ChecklistStage =
  (typeof ChecklistStage)[keyof typeof ChecklistStage];
