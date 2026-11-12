import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
export type ClassificationKind = NonNullable<
  operations["ConfigurationController_list"]["parameters"]["path"]
>["kind"];
export const loadClassifications = createAppThunk(
  "projects/loadClassifications",
  async (
    { projectId, kind }: { projectId: string; kind: ClassificationKind },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/classifications/{kind}", {
        params: { path: { projectId, kind } },
        signal,
      }),
    ),
);
export const createClassification = createAppThunk(
  "projects/createClassification",
  async (
    {
      projectId,
      kind,
      body,
    }: {
      projectId: string;
      kind: ClassificationKind;
      body: operations["ConfigurationController_create"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/classifications/{kind}", {
        params: { path: { projectId, kind } },
        body,
      }),
    ),
);
export const updateClassification = createAppThunk(
  "projects/updateClassification",
  async (
    {
      projectId,
      kind,
      id,
      body,
    }: {
      projectId: string;
      kind: ClassificationKind;
      id: string;
      body: operations["ConfigurationController_update"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH(
        "/projects/{projectId}/classifications/{kind}/{id}",
        { params: { path: { projectId, kind, id } }, body },
      ),
    ),
);
export const deleteClassification = createAppThunk(
  "projects/deleteClassification",
  async (
    {
      projectId,
      kind,
      id,
      body,
    }: {
      projectId: string;
      kind: ClassificationKind;
      id: string;
      body: operations["ConfigurationController_remove"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.DELETE(
        "/projects/{projectId}/classifications/{kind}/{id}",
        { params: { path: { projectId, kind, id } }, body },
      ),
    ),
);
export const updateProjectSettings = createAppThunk(
  "projects/updateProjectSettings",
  async (
    {
      projectId,
      body,
    }: {
      projectId: string;
      body: operations["ProjectsController_update"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH("/projects/{id}", {
        params: { path: { id: projectId } },
        body,
      }),
    ),
);
export const updateWorkspaceSettings = createAppThunk(
  "projects/updateWorkspaceSettings",
  async (
    {
      workspaceId,
      body,
    }: {
      workspaceId: string;
      body: operations["WorkspacesController_update"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH("/workspaces/{id}", {
        params: { path: { id: workspaceId } },
        body,
      }),
    ),
);
export const createStatus = createAppThunk(
  "projects/createStatus",
  async (
    {
      projectId,
      body,
    }: {
      projectId: string;
      body: operations["ConfigurationController_status"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/statuses", {
        params: { path: { projectId } },
        body,
      }),
    ),
);
export const updateStatus = createAppThunk(
  "projects/updateStatus",
  async (
    {
      projectId,
      id,
      body,
    }: {
      projectId: string;
      id: string;
      body: operations["ConfigurationController_updateStatus"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH("/projects/{projectId}/statuses/{id}", {
        params: { path: { projectId, id } },
        body,
      }),
    ),
);
export const deleteStatus = createAppThunk(
  "projects/deleteStatus",
  async (
    {
      projectId,
      id,
      body,
    }: {
      projectId: string;
      id: string;
      body: operations["ConfigurationController_removeStatus"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.DELETE("/projects/{projectId}/statuses/{id}", {
        params: { path: { projectId, id } },
        body,
      }),
    ),
);
export const loadAllClassifications = createAppThunk(
  "projects/loadAllClassifications",
  async (projectId: string, { extra, signal }) => {
    const kinds: ClassificationKind[] = [
      "task-types",
      "priorities",
      "severities",
      "labels",
    ];
    return Promise.all(
      kinds.map(async (kind) => ({
        kind,
        items: apiData(
          await extra.client.GET(
            "/projects/{projectId}/classifications/{kind}",
            { params: { path: { projectId, kind } }, signal },
          ),
        ),
      })),
    );
  },
);
