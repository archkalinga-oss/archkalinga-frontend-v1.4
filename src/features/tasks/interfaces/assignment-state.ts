import { type AssignmentRequest } from "@/features/tasks/thunks/assignment-thunks";
import type { components } from "@/shared/api/schema";
export type AssignmentState = {
  names: Record<string, string>;
  decisions: Record<
    string,
    { status: "ACCEPTED" | "DECLINED"; revision: number }
  >;
  candidates: components["schemas"]["ProfileController_discovery"];
  searchRequest?: string;
  searchKey?: string;
  loading: boolean;
  error?: string;
  hasMore: boolean;
  requests: Record<
    string,
    {
      items: AssignmentRequest[];
      requestId?: string;
      loading: boolean;
      error?: string;
    }
  >;
};
