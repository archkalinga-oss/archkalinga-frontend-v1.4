import type { components } from "@/shared/api/schema";
export type DocumentState = {
  currentVersionErrors: Record<string, boolean>;
  currentVersionsByDocumentId: Record<
    string,
    components["schemas"]["DocumentsController_history"]["currentVersion"]
  >;
  currentVersionRequestIds: Record<string, string>;
  list: components["schemas"]["DocumentsController_list"];
  history?: components["schemas"]["DocumentsController_history"];
  requestId?: string;
  historyRequest?: string;
  historyLoading?: boolean;
  historyError?: string;
  savingRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
