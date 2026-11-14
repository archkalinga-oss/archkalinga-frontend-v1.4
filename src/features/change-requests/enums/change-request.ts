export const impactTypes = [
  "SCOPE",
  "TIME",
  "COST",
  "QUALITY",
  "OTHER",
] as const;
export const requestPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

export const requestActionLabels = {
  REVIEW: "Record review",
  RESOLVE: "Record final decision",
  REOPEN: "Reopen request",
  ESCALATE: "Escalate request",
  ASSIGN_REVIEWER: "Assign reviewer",
  SUBMIT_REVISION: "Submit revised proposal",
} as const;

export const requestDecisionLabels = {
  APPROVED: "Approve",
  REJECTED: "Reject",
  RETURNED_FOR_REVISION: "Return for revision",
  CANCELLED: "Cancel request",
} as const;
