import type { components } from "@/shared/api/schema";
export type ProjectState = {
  summary?: { total: number; projectPercent?: number };
  summaryRequest?: string;
  settingsVersion: number;
  classificationRequest?: string;
  classificationEntities: Record<
    string,
    components["schemas"]["ConfigurationController_list"][number]
  >;
  classificationIds: string[];
  classificationKinds: Partial<
    Record<
      import("../thunks/project-settings-thunks").ClassificationKind,
      string[]
    >
  >;
  catalogRequest?: string;
  members: components["schemas"]["ProjectsController_members"];
  memberRequest?: string;
  saving: boolean;
  mutationRequest?: string;
  notice?: string;
  workspaces: components["schemas"]["WorkspacesController_list"];
  projects: components["schemas"]["ProjectsController_list"];
  current?: components["schemas"]["ProjectsController_detail"];
  workspaceDetail?: components["schemas"]["WorkspacesController_detail"];
  workspaceDetailRequest?: string;
  workspaceId: string;
  projectId: string;
  pending?: string;
  projectRequest?: string;
  workspaceRequest?: string;
  workspaceStatus: "idle" | "loading" | "ready" | "failed";
  workspaceListLoaded: boolean;
  projectListStatus: "idle" | "loading" | "ready" | "failed";
  projectLoadFailed?: boolean;
  loading: boolean;
  error?: string;
};
