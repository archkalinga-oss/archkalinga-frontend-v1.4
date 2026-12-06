import { ApiError, apiData } from "@/shared/api/client";
import { createAppThunk } from "@/store/createAppThunk";
import {
  defaultTaskBundleLimits,
  validateTaskBundleFiles,
} from "../api/task-bundle-api";
import type { ChecklistCommand } from "../interfaces/task-types";
import type { TaskState } from "../interfaces/task-state";
import { trackQuery, queryIsPending } from "../utils/inflight-query";
// Preserve outcome classes through Redux's serialized Error boundary.
function submissionData<T>(result: {
  data?: T;
  error?: unknown;
  response: Response;
}): T {
  try {
    return apiData(result);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status >= 500) error.code = "UNCERTAIN";
      else if (error.status === 409) error.code = `CONFLICT:${error.code}`;
      else if (
        [401, 403].includes(error.status) &&
        error.code !== "ASSIGNEE_MEMBERSHIP_REQUIRED"
      )
        error.code = "ACCESS_LOST";
    }
    throw error;
  }
}
export const loadProjectTasks = createAppThunk(
  "tasks/loadProjectTasks",
  async (
    {
      projectId,
      offset = 0,
      search = "",
    }: { projectId: string; offset?: number; search?: string },
    { extra, signal },
  ) => {
    const finish = trackQuery(
      extra,
      `tree:${JSON.stringify([projectId, offset, search])}`,
      signal,
    );
    try {
      const items: import("../interfaces/task-types").TaskTreeItem[] = [];
      for (let cursor = offset; cursor <= 10000; cursor += 100) {
        const page = apiData(
          await extra.client.GET("/projects/{projectId}/views/{kind}", {
            params: {
              path: { projectId, kind: "tree" },
              query: { offset: cursor, limit: 100, search },
            },
            signal,
          }),
        );
        if ("cardKind" in page) throw new Error("Expected task hierarchy");
        items.push(...page.items);
        if (page.items.length < 100)
          return {
            items: [...new Map(items.map((item) => [item.id, item])).values()],
          };
      }
      throw new Error(
        "Task hierarchy exceeds the supported window. Narrow the project scope.",
      );
    } finally {
      finish();
    }
  },
  {
    condition: (
      { projectId, offset = 0, search = "" },
      { getState, extra },
    ) => {
      const query = (getState() as { tasks?: TaskState }).tasks?.tree;
      return !queryIsPending(
        extra,
        "tree",
        JSON.stringify([projectId, offset, search]),
        query,
      );
    },
  },
);
export const loadChecklistBoard = createAppThunk(
  "tasks/loadChecklistBoard",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) => {
    const finish = trackQuery(
      extra,
      `board:${JSON.stringify([projectId, offset])}`,
      signal,
    );
    try {
      const items: import("../interfaces/task-types").ChecklistBoardItem[] = [];
      let cursor = offset;
      while (cursor <= 10000) {
        const page = apiData(
          await extra.client.GET("/projects/{projectId}/views/{kind}", {
            params: {
              path: { projectId, kind: "board" },
              query: { offset: cursor, limit: 100 },
            },
            signal,
          }),
        );
        if (!("cardKind" in page)) throw new Error("Expected checklist board");
        items.push(...page.items);
        if (!page.hasMore)
          return {
            ...page,
            items: [...new Map(items.map((item) => [item.id, item])).values()],
            hasMore: false,
            nextOffset: null,
          };
        if (page.nextOffset === null || page.nextOffset <= cursor)
          throw new Error("Invalid board pagination");
        cursor = page.nextOffset;
      }
      throw new Error(
        "Checklist board exceeds the supported window. Narrow the project scope.",
      );
    } finally {
      finish();
    }
  },
  {
    condition: ({ projectId, offset = 0 }, { getState, extra }) => {
      const query = (getState() as { tasks?: TaskState }).tasks?.board;
      return !queryIsPending(
        extra,
        "board",
        JSON.stringify([projectId, offset]),
        query,
      );
    },
  },
);
export const loadTaskChoices = createAppThunk(
  "tasks/loadTaskChoices",
  async (
    {
      projectId,
      offset = 0,
      search = "",
    }: { projectId: string; offset?: number; search?: string },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/tasks", {
        params: { path: { projectId }, query: { offset, limit: 100, search } },
        signal,
      }),
    ),
);
export const loadTask = createAppThunk(
  "tasks/loadTask",
  async (
    { projectId, taskId }: { projectId: string; taskId: string },
    { extra, signal },
  ) => {
    try {
      return apiData(
        await extra.client.GET("/projects/{projectId}/tasks/{taskId}", {
          params: { path: { projectId, taskId } },
          signal,
        }),
      );
    } catch (error) {
      if (error instanceof ApiError && [401, 403, 404].includes(error.status))
        error.code = "ACCESS_LOST";
      throw error;
    }
  },
);
export const commandChecklist = createAppThunk(
  "tasks/commandChecklist",
  async (
    {
      projectId,
      itemId,
      taskId,
      body,
    }: {
      projectId: string;
      itemId: string;
      taskId: string;
      body: ChecklistCommand;
    },
    { extra },
  ) => {
    const result = submissionData(
      await extra.client.POST(
        "/projects/{projectId}/checklist/{itemId}/commands",
        { params: { path: { projectId, itemId } }, body },
      ),
    );
    // The command receipt is not a fresh authorization projection. Reload capabilities.
    void taskId;
    return result;
  },
);

export const createTaskPackage = createAppThunk(
  "tasks/createTaskPackage",
  async (
    {
      projectId,
      body,
      files,
    }: {
      projectId: string;
      body: import("../api/task-bundle-api").TaskBundleInput;
      files: Record<string, File>;
    },
    { extra },
  ) => {
    validateTaskBundleFiles(
      body,
      Object.entries(files).map(([fileKey, file]) => ({ fileKey, file })),
      defaultTaskBundleLimits,
    );
    const result = submissionData(
      await extra.client.POST("/projects/{projectId}/task-submissions", {
        params: { path: { projectId } },
        // OpenAPI marks the compatibility selector required because it has a default.
        // The server accepts user IDs alone; never add the other selector to the wire body.
        body: body as import("@/shared/api/schema").components["schemas"]["TaskSubmissionInput"],
        bodySerializer: () => {
          if (!Object.keys(files).length) return JSON.stringify(body);
          const data = new FormData();
          data.set("payload", JSON.stringify(body));
          for (const [key, file] of Object.entries(files)) data.set(key, file);
          return data;
        },
      }),
    );
    return result;
  },
);
export const loadAssignmentMembers = createAppThunk(
  "tasks/loadAssignmentMembers",
  async (projectId: string, { extra, signal }) => {
    const items: import("@/shared/api/schema").components["schemas"]["ProjectsMembersController_assignmentMembers"]["items"] =
      [];
    let offset = 0;
    for (;;) {
      const page = apiData(
        await extra.client.GET("/projects/{id}/assignment-members", {
          params: { path: { id: projectId }, query: { offset, limit: 100 } },
          signal,
        }),
      );
      items.push(...page.items);
      if (page.nextOffset === null) return { items, nextOffset: null };
      if (page.nextOffset <= offset)
        throw new Error("Invalid member pagination");
      offset = page.nextOffset;
    }
  },
);
export const loadTaskForm = createAppThunk(
  "tasks/loadTaskForm",
  async (
    { projectId, taskId }: { projectId: string; taskId: string },
    { extra, signal },
  ) =>
    submissionData(
      await extra.client.GET(
        "/projects/{projectId}/task-submissions/{taskId}",
        {
          params: { path: { projectId, taskId } },
          signal,
        },
      ),
    ),
);
export const saveTaskForm = createAppThunk(
  "tasks/saveTaskForm",
  async (
    {
      projectId,
      taskId,
      body,
      files,
    }: {
      projectId: string;
      taskId: string;
      body: import("../api/task-form-adapter").TaskFormEdit;
      files: Record<string, File>;
    },
    { extra },
  ) =>
    submissionData(
      await extra.client.PATCH(
        "/projects/{projectId}/task-submissions/{taskId}",
        {
          params: { path: { projectId, taskId } },
          body,
          bodySerializer: () => {
            if (!Object.keys(files).length) return JSON.stringify(body);
            const data = new FormData();
            data.set("payload", JSON.stringify(body));
            for (const [key, file] of Object.entries(files))
              data.set(key, file);
            return data;
          },
        },
      ),
    ),
);
