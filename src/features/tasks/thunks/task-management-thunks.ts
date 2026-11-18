import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
export const moveTask = createAppThunk(
  "tasks/moveTask",
  async (
    {
      projectId,
      id,
      body,
    }: {
      projectId: string;
      id: string;
      body: operations["StructureController_move"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/tasks/{id}/move", {
        params: { path: { projectId, id } },
        body,
      }),
    ),
);
export const deleteTask = createAppThunk(
  "tasks/deleteTask",
  async (
    {
      projectId,
      id,
      expectedRevision,
    }: { projectId: string; id: string; expectedRevision: number },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/tasks/{id}/delete", {
        params: { path: { projectId, id } },
        body: { expectedRevision },
      }),
    ),
);
export const changeTaskReportee = createAppThunk(
  "tasks/changeTaskReportee",
  async (
    {
      projectId,
      taskId,
      body,
    }: {
      projectId: string;
      taskId: string;
      body: operations["WorkController_reportee"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/tasks/{taskId}/reportee", {
        params: { path: { projectId, taskId } },
        body,
      }),
    ),
);
export const removeTaskReportee = createAppThunk(
  "tasks/removeTaskReportee",
  async (
    {
      projectId,
      id,
      expectedRevision,
    }: { projectId: string; id: string; expectedRevision: number },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/tasks/{id}/remove-reportee",
        { params: { path: { projectId, id } }, body: { expectedRevision } },
      ),
    ),
);
export const reopenTask = createAppThunk(
  "tasks/reopenTask",
  async (
    {
      projectId,
      id,
      body,
    }: {
      projectId: string;
      id: string;
      body: operations["StructureController_reopen"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/tasks/{id}/reopen", {
        params: { path: { projectId, id } },
        body,
      }),
    ),
);
export const loadChecklistHistory = createAppThunk(
  "tasks/loadChecklistHistory",
  async (
    {
      projectId,
      itemId,
      offset = 0,
    }: { projectId: string; itemId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET(
        "/projects/{projectId}/checklist/{itemId}/history",
        {
          params: { path: { projectId, itemId }, query: { offset, limit: 30 } },
          signal,
        },
      ),
    ),
);
export const loadSubmissionDetails = createAppThunk(
  "tasks/loadSubmissionDetails",
  async (
    {
      projectId,
      itemId,
      submissionId,
      kind,
      offset = 0,
    }: {
      projectId: string;
      itemId: string;
      submissionId: string;
      kind: "evidence" | "notes";
      offset?: number;
    },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET(
        "/projects/{projectId}/checklist/{itemId}/history/{submissionId}/{kind}",
        {
          params: {
            path: { projectId, itemId, submissionId, kind },
            query: { offset, limit: 100 },
          },
          signal,
        },
      ),
    ),
);
export const saveReviewNote = createAppThunk(
  "tasks/saveReviewNote",
  async (
    {
      projectId,
      itemId,
      body,
    }: {
      projectId: string;
      itemId: string;
      body: operations["ChecklistController_note"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/checklist/{itemId}/review-notes",
        { params: { path: { projectId, itemId } }, body },
      ),
    ),
);
