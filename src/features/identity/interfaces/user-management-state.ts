import type { components } from "@/shared/api/schema";
export type UserManagementState = {
  people: components["schemas"]["ProfileController_discovery"];
  users: components["schemas"]["ProfileController_users"];
  offboarding?: components["schemas"]["ProfileController_offboarding"];
  requestId?: string;
  offboardingRequest?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
