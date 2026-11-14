import { apiData } from "@/shared/api/client";
import { createAppThunk } from "@/store/createAppThunk";
export const loadWorkspaces = createAppThunk(
  "projects/loadWorkspaces",
  async (_, { extra, signal }) => {
    const rows: import("@/shared/api/schema").components["schemas"]["WorkspacesController_list"] =
      [];
    for (let offset = 0; offset <= 100000; offset += 100) {
      const page = apiData(
        await extra.client.GET("/workspaces", {
          params: { query: { offset, limit: 100 } },
          signal,
        }),
      );
      rows.push(...page);
      if (page.length < 100) return rows;
    }
    throw new Error("Workspace pagination limit reached");
  },
);
export const loadWorkspaceProjects = createAppThunk(
  "projects/loadWorkspaceProjects",
  async (workspaceId: string, { extra, signal }) => {
    const rows: import("@/shared/api/schema").components["schemas"]["ProjectsController_list"] =
      [];
    for (let offset = 0; offset <= 100000; offset += 100) {
      const page = apiData(
        await extra.client.GET("/workspaces/{workspaceId}/projects", {
          params: { path: { workspaceId }, query: { offset, limit: 100 } },
          signal,
        }),
      );
      rows.push(...page);
      if (page.length < 100) return rows;
    }
    throw new Error("Project pagination limit reached");
  },
);
export const loadProject = createAppThunk(
  "projects/loadProject",
  async (projectId: string, { extra, signal }) =>
    apiData(
      await extra.client.GET("/projects/{id}", {
        params: { path: { id: projectId } },
        signal,
      }),
    ),
);
export const createWorkspace = createAppThunk(
  "projects/createWorkspace",
  async (name: string, { extra }) =>
    apiData(await extra.client.POST("/workspaces", { body: { name } })),
);
export const createProject = createAppThunk(
  "projects/createProject",
  async (
    {
      workspaceId,
      name,
      description,
      plannedStartDate,
      requiredFinishDate,
    }: {
      workspaceId: string;
      name: string;
      description: string;
      plannedStartDate?: string;
      requiredFinishDate?: string;
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/workspaces/{workspaceId}/projects", {
        params: { path: { workspaceId } },
        body: {
          name,
          description,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          ...(plannedStartDate ? { plannedStartDate } : {}),
          ...(requiredFinishDate ? { requiredFinishDate } : {}),
        },
      }),
    ),
);
export const loadProjectMembers = createAppThunk(
  "projects/loadProjectMembers",
  async (projectId: string, { extra, signal }) =>
    apiData(
      await extra.client.GET("/projects/{id}/members", {
        params: { path: { id: projectId }, query: { limit: 100 } },
        signal,
      }),
    ),
);
export const inviteProjectMember = createAppThunk(
  "projects/inviteProjectMember",
  async (
    {
      projectId,
      email,
      roleId,
    }: { projectId: string; email: string; roleId: string },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{id}/invitations", {
        params: { path: { id: projectId } },
        body: { email, roleId },
      }),
    ),
);
export const loadProjectSummary = createAppThunk(
  "projects/loadProjectSummary",
  async (projectId: string, { extra, signal }) => {
    const result = apiData(
      await extra.client.GET("/projects/{projectId}/tasks", {
        params: { path: { projectId }, query: { limit: 1, offset: 0 } },
        signal,
      }),
    );
    return { total: result.total, projectPercent: result.projectPercent };
  },
);

export const loadWorkspaceDetail = createAppThunk(
  "projects/loadWorkspaceDetail",
  async (workspaceId: string, { extra, signal }) =>
    apiData(
      await extra.client.GET("/workspaces/{id}", {
        params: { path: { id: workspaceId } },
        signal,
      }),
    ),
);
