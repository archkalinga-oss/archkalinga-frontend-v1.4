import { resolveImpactNodes } from "../utils/request-impact-map";
import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
export const loadChangeRequests = createAppThunk(
  "requests/loadChangeRequests",
  async (
    {
      projectId,
      taskId,
      offset = 0,
      ...filters
    }: { projectId: string; taskId?: string; offset?: number } & NonNullable<
      operations["ChangeRequestsController_list"]["parameters"]["query"]
    >,
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/change-requests", {
        params: {
          path: { projectId },
          query: { ...filters, taskId, offset, limit: filters.limit ?? 50 },
        },
        signal,
      }),
    ),
);
export const createChangeRequest = createAppThunk(
  "requests/createChangeRequest",
  async (
    {
      projectId,
      taskId,
      body,
    }: {
      projectId: string;
      taskId: string;
      body: operations["ChangeRequestsController_create"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/change-requests/tasks/{taskId}",
        { params: { path: { projectId, taskId } }, body },
      ),
    ),
);
export const loadChangeRequest = createAppThunk(
  "requests/loadChangeRequest",
  async (
    { projectId, requestId }: { projectId: string; requestId: string },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET(
        "/projects/{projectId}/change-requests/{requestId}",
        { params: { path: { projectId, requestId } }, signal },
      ),
    ),
);
export const commandChangeRequest = createAppThunk(
  "requests/commandChangeRequest",
  async (
    {
      projectId,
      requestId,
      body,
    }: {
      projectId: string;
      requestId: string;
      body: operations["ChangeRequestsController_command"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/change-requests/{requestId}/commands",
        { params: { path: { projectId, requestId } }, body },
      ),
    ),
);
export const loadRequestMessages = createAppThunk(
  "requests/loadRequestMessages",
  async (
    {
      projectId,
      requestId,
      offset = 0,
    }: { projectId: string; requestId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET(
        "/projects/{projectId}/change-requests/{requestId}/messages",
        {
          params: { path: { projectId, requestId }, query: { offset } },
          signal,
        },
      ),
    ),
);
export const sendRequestMessage = createAppThunk(
  "requests/sendRequestMessage",
  async (
    {
      projectId,
      requestId,
      body,
      file,
    }: {
      projectId: string;
      requestId: string;
      body: operations["ChangeRequestsController_message"]["requestBody"]["content"]["application/json"];
      file?: File;
    },
    { extra },
  ) => {
    if (!file)
      return apiData(
        await extra.client.POST(
          "/projects/{projectId}/change-requests/{requestId}/messages",
          { params: { path: { projectId, requestId } }, body },
        ),
      );
    if (file.size <= 64 * 1024) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const bytesBase64 = btoa(
        Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""),
      );
      return apiData(
        await extra.client.POST(
          "/projects/{projectId}/change-requests/{requestId}/files",
          {
            params: { path: { projectId, requestId } },
            body: {
              ...body,
              fileName: file.name,
              contentType: file.type || "application/octet-stream",
              bytesBase64,
            },
          },
        ),
      );
    }
    return apiData(
      await extra.client.POST(
        "/projects/{projectId}/change-requests/{requestId}/files/multipart",
        {
          params: { path: { projectId, requestId } },
          body: { payload: JSON.stringify(body), file: file.name },
          bodySerializer: () => {
            const form = new FormData();
            form.set("payload", JSON.stringify(body));
            form.set("file", file);
            return form;
          },
        },
      ),
    );
  },
);
export const editRequestMessage = createAppThunk(
  "requests/editRequestMessage",
  async (
    {
      projectId,
      requestId,
      messageId,
      body,
    }: {
      projectId: string;
      requestId: string;
      messageId: string;
      body: operations["ChangeRequestsController_editMessage"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH(
        "/projects/{projectId}/change-requests/{requestId}/messages/{messageId}",
        { params: { path: { projectId, requestId, messageId } }, body },
      ),
    ),
);
export const downloadRequestAttachment = createAppThunk(
  "requests/downloadRequestAttachment",
  async (
    {
      projectId,
      attachmentId,
      fileName,
    }: { projectId: string; attachmentId: string; fileName: string },
    { extra },
  ) => {
    const result = await extra.client.GET(
      "/projects/{projectId}/change-requests/files/{attachmentId}/content",
      { params: { path: { projectId, attachmentId } }, parseAs: "blob" },
    );
    const url = URL.createObjectURL(apiData(result));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
);
export const loadRequestImpactMap = createAppThunk(
  "requests/loadRequestImpactMap",
  async (
    { projectId, requestId }: { projectId: string; requestId: string },
    { extra, signal },
  ) => {
    const result = apiData(
      await extra.client.GET(
        "/projects/{projectId}/change-requests/{requestId}/impact-map",
        { params: { path: { projectId, requestId } }, signal },
      ),
    );
    return {
      ...result,
      nodes: await resolveImpactNodes(result.nodes, async (taskId) => {
        const task = apiData(
          await extra.client.GET("/projects/{projectId}/tasks/{taskId}", {
            params: { path: { projectId, taskId } },
            signal,
          }),
        );
        return task.title;
      }),
    };
  },
);

// The task form owns these choices; do not replace a request detail/list behind a modal.
export const loadRequestTaskOptions = createAppThunk(
  "requests/loadRequestTaskOptions",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/change-requests", {
        params: {
          path: { projectId },
          query: { offset, limit: 100, sortBy: "updatedAt" },
        },
        signal,
      }),
    ),
);

export const loadRequestActivity = createAppThunk(
  "requests/loadRequestActivity",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/activity", {
        params: { path: { projectId }, query: { offset, limit: 50 } },
        signal,
      }),
    ),
);
