import type { components } from "@/shared/api/schema";
type S = components["schemas"];
export type TaskDetailSummary = {
  documents: number | null;
  comments: number | null;
  openRequests: number | null;
  deliverables: {
    id: string;
    name: string;
    uploaded: boolean | null;
    attachmentId?: string | null;
  }[];
  schedule: S["SchedulingController_item"] | undefined;
};
