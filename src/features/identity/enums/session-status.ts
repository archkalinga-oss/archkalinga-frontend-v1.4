export const SessionStatus = {
  Idle: "idle",
  Loading: "loading",
  Authenticated: "authenticated",
  Anonymous: "anonymous",
  Unavailable: "unavailable",
} as const;
export type SessionStatus = (typeof SessionStatus)[keyof typeof SessionStatus];
