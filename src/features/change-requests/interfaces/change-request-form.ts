import type { components } from "@/shared/api/schema";
import type { CreateChangeRequest } from "./change-request";
export type ChangeRequestFields = {
  title: string;
  reason: string;
  proposal: string;
  impact: CreateChangeRequest["impactType"];
  priority: NonNullable<CreateChangeRequest["priority"]>;
  checklistId: string;
  documentIds: string[];
  cost: string;
  days: string;
};
export type ChangeRequestFormController = {
  values: ChangeRequestFields;
  updateFields: (patch: Partial<ChangeRequestFields>) => void;
  submitRequest: () => Promise<void>;
  checklistChoices: { value: string; label: string }[];
  documents: components["schemas"]["DocumentsController_list"];
};
