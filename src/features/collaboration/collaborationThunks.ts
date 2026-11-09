import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
export const loadNotifications = createAppThunk(
  "collaboration/loadNotifications",
  async (cursor: string | undefined, { extra, signal }) => {
    const [list, summary] = await Promise.all([
      extra.client
        .GET("/notifications", { params: { query: { cursor } }, signal })
        .then(apiData),
      extra.client.GET("/notifications/summary", { signal }).then(apiData),
    ]);
    return { ...list, summary };
  },
);
export const updateNotification = createAppThunk(
  "collaboration/updateNotification",
  async (
    { id, action }: { id: string; action: "READ" | "DISMISS" },
    { extra },
  ) => {
    apiData(
      await extra.client.PATCH("/notifications/{id}", {
        params: { path: { id } },
        body: { action },
      }),
    );
    return { updatedAt: new Date().toISOString() };
  },
);
export const loadTaskComments = createAppThunk(
  "collaboration/loadTaskComments",
  async (
    {
      projectId,
      taskId,
      offset = 0,
    }: { projectId: string; taskId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/tasks/{taskId}/comments", {
        params: { path: { projectId, taskId }, query: { offset } },
        signal,
      }),
    ),
);
export const addTaskComment = createAppThunk(
  "collaboration/addTaskComment",
  async (
    {
      projectId,
      taskId,
      body,
      idempotencyKey,
      parentCommentId,
    }: {
      projectId: string;
      taskId: string;
      body: string;
      idempotencyKey: string;
      parentCommentId?: string;
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/tasks/{taskId}/comments", {
        params: { path: { projectId, taskId } },
        body: {
          body,
          idempotencyKey,
          ...(parentCommentId ? { parentCommentId } : {}),
        },
      }),
    ),
);
export const loadProjectActivity = createAppThunk(
  "collaboration/loadProjectActivity",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/activity", {
        params: { path: { projectId }, query: { offset } },
        signal,
      }),
    ),
);
export const editTaskComment = createAppThunk(
  "collaboration/editTaskComment",
  async (
    {
      projectId,
      taskId,
      id,
      body,
    }: {
      projectId: string;
      taskId: string;
      id: string;
      body: import("@/shared/api/schema").operations["CollaborationController_edit"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH(
        "/projects/{projectId}/tasks/{taskId}/comments/{id}",
        {
          params: { path: { projectId, taskId, id } },
          body,
        },
      ),
    ),
);

export const loadCommentAuthors = createAppThunk(
  "collaboration/loadCommentAuthors",
  async (projectId: string, { extra, signal }) => {
    const names: Record<string, string> = {};
    let offset = 0;
    for (;;) {
      const rows = apiData(
        await extra.client.GET("/projects/{id}/members", {
          params: { path: { id: projectId }, query: { offset } },
          signal,
        }),
      );
      for (const row of rows) names[row.membership.userId] = row.displayName;
      if (rows.length < 30) return names;
      offset += rows.length;
    }
  },
);
