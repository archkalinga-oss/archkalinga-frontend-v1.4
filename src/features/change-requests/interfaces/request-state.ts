import type { components } from "@/shared/api/schema";
import type { RequestFormDraft } from "../utils/request-form-draft";
export type RequestState = {
  formDrafts: Record<string, RequestFormDraft>;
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
