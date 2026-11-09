import { createSlice } from "@reduxjs/toolkit";
import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
import {
  clearUserData,
  clearAuthorizedViews,
  changeProject,
  changeWorkspace,
} from "@/store/events";
import type { components } from "@/shared/api/schema";
type S = components["schemas"];
export type DetailFacts = {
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
export const factKey = (taskId: string, itemId?: string) =>
  `${taskId}:${itemId ?? "task"}`;
export const loadDetailFacts = createAppThunk(
  "detailFacts/load",
  async (
    {
      projectId,
      taskId,
      itemId,
      runId,
    }: {
      projectId: string;
      taskId: string;
      itemId?: string;
      runId?: string | null;
    },
    { extra, signal },
  ) => {
    async function documents() {
      const rows: S["DocumentsController_list"] = [];
      for (let offset = 0; ; ) {
        const page = apiData(
          await extra.client.GET(
            "/projects/{projectId}/tasks/{taskId}/documents",
            {
              params: { path: { projectId, taskId }, query: { offset } },
              signal,
            },
          ),
        );
        rows.push(...page);
        if (page.length < 30) break;
        offset += page.length;
      }
      const relevant = rows.filter(
        (row) =>
          !row.document.deletedAt &&
          (itemId
            ? row.document.checklistItemId === itemId
            : !row.document.checklistItemId),
      );
      const deliverables = itemId
        ? await Promise.all(
            relevant.map(async (row) => {
              try {
                const detail = apiData(
                  await extra.client.GET(
                    "/projects/{projectId}/documents/{id}",
                    {
                      params: { path: { projectId, id: row.document.id } },
                      signal,
                    },
                  ),
                );
                return {
                  id: row.document.id,
                  name: row.definition.name,
                  attachmentId: detail.currentVersion?.tombstonedAt
                    ? null
                    : (detail.currentVersion?.id ?? null),
                  uploaded:
                    !!detail.currentVersion &&
                    !detail.currentVersion.tombstonedAt,
                };
              } catch {
                return {
                  id: row.document.id,
                  name: row.definition.name,
                  uploaded: null,
                };
              }
            }),
          )
        : [];
      return { count: relevant.length, deliverables };
    }
    async function comments() {
      let count = 0;
      for (let offset = 0; ; ) {
        const page = apiData(
          await extra.client.GET(
            "/projects/{projectId}/tasks/{taskId}/comments",
            {
              params: { path: { projectId, taskId }, query: { offset } },
              signal,
            },
          ),
        );
        count += page.filter((row) => !row.deletedAt).length;
        if (page.length < 30) return count;
        offset += page.length;
      }
    }
    async function requests() {
      let count = 0;
      for (let offset = 0; ; ) {
        const page = apiData(
          await extra.client.GET("/projects/{projectId}/change-requests", {
            params: { path: { projectId }, query: { taskId, offset } },
            signal,
          }),
        );
        count += page.items.filter(
          (row) => !["APPROVED", "REJECTED", "CANCELLED"].includes(row.status),
        ).length;
        if (!page.hasMore) return count;
        offset += page.items.length;
        if (!page.items.length) return count;
      }
    }
    const results = await Promise.allSettled([
      documents(),
      comments(),
      requests(),
      extra.client
        .GET("/projects/{projectId}/schedule/items/{kind}/{id}", {
          params: {
            path: {
              projectId,
              kind: itemId ? "checklist" : "task",
              id: itemId ?? taskId,
            },
            query: { runId: runId ?? undefined },
          },
          signal,
        })
        .then(apiData),
    ]);
    const [docs, discussion, changes, schedule] = results;
    return {
      documents: docs.status === "fulfilled" ? docs.value.count : null,
      deliverables: docs.status === "fulfilled" ? docs.value.deliverables : [],
      comments: discussion.status === "fulfilled" ? discussion.value : null,
      openRequests: changes.status === "fulfilled" ? changes.value : null,
      schedule: schedule.status === "fulfilled" ? schedule.value : undefined,
    } satisfies DetailFacts;
  },
);
type State = {
  entries: Record<string, DetailFacts>;
  requests: Record<string, string>;
  version: number;
};
const initial: State = { entries: {}, requests: {}, version: 0 };
const slice = createSlice({
  name: "detailFacts",
  initialState: initial,
  reducers: {},
  extraReducers: (b) => {
    for (const event of [
      clearUserData,
      clearAuthorizedViews,
      changeProject,
      changeWorkspace,
    ])
      b.addCase(event, (s) => ({ ...initial, version: s.version + 1 }));
    b.addCase(loadDetailFacts.pending, (s, a) => {
      s.requests[factKey(a.meta.arg.taskId, a.meta.arg.itemId)] =
        a.meta.requestId;
    });
    b.addCase(loadDetailFacts.fulfilled, (s, a) => {
      const key = factKey(a.meta.arg.taskId, a.meta.arg.itemId);
      if (s.requests[key] === a.meta.requestId) s.entries[key] = a.payload;
    });
  },
});
export default slice.reducer;
