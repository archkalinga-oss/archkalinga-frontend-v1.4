import type { components } from "@/shared/api/schema";
import type { CreateChangeRequest } from "./change-request";
export type ChangeRequestFields = {
  title: string;
  reason: string;
  proposal: string;
  impact: CreateChangeRequest["impactType"];
  priority: NonNullable<CreateChangeRequest["priority"]>;
  documentIds: string[];
  cost: string;
  days: string;
};
export type ChangeRequestFormController = {
  values: ChangeRequestFields;
  updateFields: (patch: Partial<ChangeRequestFields>) => void;
  submitRequest: () => Promise<void>;
  documents: components["schemas"]["DocumentsController_list"];
};
