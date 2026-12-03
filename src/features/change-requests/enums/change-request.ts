export const impactTypes = [
  "SCOPE",
  "TIME",
  "COST",
  "QUALITY",
  "OTHER",
] as const;
export const requestPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export const requestStatusLabels = {
  OPEN: "Open",
  ESCALATED: "Escalated",
  AWAITING_WORK: "Awaiting work",
  RESOLUTION_PROPOSED: "Resolution proposed",
  RESOLVED: "Resolved",
  CLOSED: "Closed without resolution",
} as const;
export const requestActionLabels = {
  ESCALATE: "Raise to next reportee",
  REQUIRE_WORK: "Work required",
  PROPOSE_RESOLUTION: "Propose solution",
  PASS_DOWN: "Pass solution down",
  ACCEPT: "Accept solution",
  RETURN: "Return for clarification",
  CLOSE: "Close without resolution",
  REOPEN: "Reopen request",
  TRANSFER: "Take over request",
} as const;
