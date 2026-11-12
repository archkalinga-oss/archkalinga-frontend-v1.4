import { SessionStatus } from "@/features/identity/enums/session-status";
import type { components } from "@/shared/api/schema";
export type IdentityState = {
  sessions?: components["schemas"]["SessionController_list"];
  sessionsLoading?: boolean;
  sessionsError?: string;
  sessionsRequestId?: string;
  revokingSessionId?: string;
  sessionMutationRequestId?: string;
  saving?: boolean;
  restoring?: boolean;
  notice?: string;
  profile: components["schemas"]["ProfileController_me"] | null;
  status: SessionStatus;
  error: string | null;
  challengeToken?: string;
};
