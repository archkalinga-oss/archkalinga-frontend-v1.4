import { serializeCommandError } from "@/shared/api/request-outcome";
import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
export const loadTaskDocuments = createAppThunk(
  "documents/loadTaskDocuments",
  async (
    {
      projectId,
      taskId,
      offset = 0,
    }: { projectId: string; taskId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/tasks/{taskId}/documents", {
        params: { path: { projectId, taskId }, query: { offset } },
        signal,
      }),
    ),
);
export const defineTaskDocument = createAppThunk(
  "documents/defineTaskDocument",
  async (
    {
      projectId,
      taskId,
      body,
    }: {
      projectId: string;
      taskId: string;
      body: operations["DocumentsController_define"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/tasks/{taskId}/documents",
        { params: { path: { projectId, taskId } }, body },
      ),
    ),
);
export const loadDocumentHistory = createAppThunk(
  "documents/loadDocumentHistory",
  async (
    {
      projectId,
      id,
      offset = 0,
      versionsOffset,
      revisionsOffset,
    }: {
      projectId: string;
      id: string;
      offset?: number;
      versionsOffset?: number;
      revisionsOffset?: number;
    },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/documents/{id}", {
        params: {
          path: { projectId, id },
          query: {
            offset,
            versionsOffset,
            revisionsOffset,
            versionsLimit: 30,
            revisionsLimit: 30,
          },
        },
        signal,
      }),
    ),
);
export const uploadDocumentVersion = createAppThunk(
  "documents/uploadDocumentVersion",
  async (
    {
      projectId,
      id,
      file,
      idempotencyKey,
    }: { projectId: string; id: string; file: File; idempotencyKey: string },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/documents/{id}/files", {
        params: { path: { projectId, id } },
        body: { file: file.name, idempotencyKey },
        bodySerializer: () => {
          const form = new FormData();
          form.set("file", file);
          form.set("idempotencyKey", idempotencyKey);
          return form;
        },
      }),
    ),
  { serializeError: serializeCommandError },
);
export const downloadDocumentVersion = createAppThunk(
  "documents/downloadDocumentVersion",
  async (
    {
      projectId,
      id,
      fileName,
    }: { projectId: string; id: string; fileName: string },
    { extra },
  ) => {
    const result = await extra.client.GET(
      "/projects/{projectId}/attachments/{id}/content",
      { params: { path: { projectId, id } }, parseAs: "blob" },
    );
    const blob = apiData(result);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return id;
  },
);
export const reviseDocumentDefinition = createAppThunk(
  "documents/reviseDocumentDefinition",
  async (
    {
      projectId,
      id,
      body,
    }: {
      projectId: string;
      id: string;
      body: operations["DocumentsController_revise"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH("/projects/{projectId}/documents/{id}", {
        params: { path: { projectId, id } },
        body,
      }),
    ),
);
export const deleteDocumentDefinition = createAppThunk(
  "documents/deleteDocumentDefinition",
  async (
    {
      projectId,
      id,
      expectedRevision,
    }: { projectId: string; id: string; expectedRevision: number },
    { extra },
  ) =>
    apiData(
      await extra.client.DELETE("/projects/{projectId}/documents/{id}", {
        params: { path: { projectId, id } },
        body: { expectedRevision },
      }),
    ),
);
export const referenceDocumentVersion = createAppThunk(
  "documents/referenceDocumentVersion",
  async (
    {
      projectId,
      id,
      sourceAttachmentId,
      expectedRevision,
      idempotencyKey,
    }: {
      projectId: string;
      id: string;
      sourceAttachmentId: string;
      expectedRevision: number;
      idempotencyKey: string;
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/documents/{id}/references",
        {
          params: { path: { projectId, id } },
          body: { sourceAttachmentId, expectedRevision, idempotencyKey },
        },
      ),
    ),
);
export const tombstoneDocumentVersion = createAppThunk(
  "documents/tombstoneDocumentVersion",
  async ({ projectId, id }: { projectId: string; id: string }, { extra }) =>
    apiData(
      await extra.client.DELETE("/projects/{projectId}/attachments/{id}", {
        params: { path: { projectId, id } },
      }),
    ),
);

export const loadCurrentDocumentVersion = createAppThunk(
  "documents/loadCurrentDocumentVersion",
  async (
    { projectId, id }: { projectId: string; id: string },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/documents/{id}", {
        params: { path: { projectId, id }, query: { offset: 0 } },
        signal,
      }),
    ),
);

export const readFilePreview = createAppThunk(
  "documents/readFilePreview",
  async (
    { projectId, id }: { projectId: string; id: string },
    { extra, signal },
  ) => {
    const blob = apiData(
      await extra.client.GET("/projects/{projectId}/attachments/{id}/content", {
        params: { path: { projectId, id } },
        parseAs: "blob",
        signal,
      }),
    );
    const type = blob.type.split(";")[0].toLowerCase();
    if (
      (type.startsWith("text/") || type === "application/json") &&
      blob.size <= 1024 * 1024
    )
      return { kind: "text" as const, text: await blob.text(), url: null };
    if (
      [
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "application/pdf",
      ].includes(type)
    )
      return {
        kind:
          type === "application/pdf" ? ("pdf" as const) : ("image" as const),
        text: null,
        url: URL.createObjectURL(blob),
      };
    return { kind: "unsupported" as const, text: null, url: null };
  },
);
