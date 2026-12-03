import type { ChangeRequestFields } from "../interfaces/change-request-form";
export type RequestFormDraft = {
  values: ChangeRequestFields;
  open: boolean;
  intent?: { json: string; key: string };
};
export const emptyRequestFormDraft: RequestFormDraft = {
  values: {
    title: "",
    reason: "",
    proposal: "",
    impact: "SCOPE",
    priority: "NORMAL",
    documentIds: [],
    cost: "",
    days: "",
  },
  open: false,
};
