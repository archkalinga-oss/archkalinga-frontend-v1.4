import type { components } from "@/shared/api/schema";
export type RequestState = {
  listTaskId?: string;
  messages: components["schemas"]["ChangeRequestsController_messages"];
  messageRequest?: string;
  impactRequest?: string;
  impactMap?: components["schemas"]["ChangeRequestsController_impactMap"];
  list: components["schemas"]["ChangeRequestsController_list"];
  detail?: components["schemas"]["ChangeRequestsController_read"];
  listRequest?: string;
  detailRequest?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
