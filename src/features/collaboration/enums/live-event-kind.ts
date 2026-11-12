export const LiveEventKind = {
  Reconcile: "RECONCILE",
  SessionEnded: "SESSION_ENDED",
  ReconnectRequired: "RECONNECT_REQUIRED",
} as const;
export type LiveEventKind = (typeof LiveEventKind)[keyof typeof LiveEventKind];
