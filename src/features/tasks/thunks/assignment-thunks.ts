import { serializeCommandError } from "@/shared/api/request-outcome";
import { apiData } from "@/shared/api/client";
import type { components } from "@/shared/api/schema";
import { peopleSearchQuery } from "@/shared/lib/people-search";
import { createAppThunk } from "@/store/createAppThunk";
export type AssignmentRequest =
  components["schemas"]["TaskAssignmentConsentController_list"]["items"][number];
export type AssignmentDecision =
  components["schemas"]["RequestTaskAssignmentDecisionDto"];
export const searchAssignmentCandidates = createAppThunk(
  "assignments/searchCandidates",
  async (
    {
      workspaceId,
      search,
      offset = 0,
    }: { workspaceId: string; search: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/identity/discovery/{workspaceId}", {
        params: {
          path: { workspaceId },
          query: { q: peopleSearchQuery(search), offset, limit: 30 },
        },
        signal,
      }),
    ),
);
export const assignmentScope = (arg: { projectId: string; taskId?: string }) =>
  `${arg.projectId}:${arg.taskId ?? "inbox"}`;
export const loadAssignmentRequests = createAppThunk(
  "assignments/loadRequests",
  async (
    { projectId, taskId }: { projectId: string; taskId?: string },
    { extra, signal },
  ) => {
    const items: AssignmentRequest[] = [];
    let offset = 0;
    for (;;) {
      const page = apiData(
        await extra.client.GET("/projects/{projectId}/assignment-requests", {
          params: {
            path: { projectId },
            query: { offset, limit: 100, ...(taskId ? { taskId } : {}) },
          },
          signal,
        }),
      );
      items.push(...page.items);
      if (page.nextOffset === null) return items;
      if (page.nextOffset <= offset)
        throw new Error("Invalid assignment request pagination");
      offset = page.nextOffset;
    }
  },
  {
    condition: (arg, { getState }) => {
      const state = getState() as {
        assignments?: { requests: Record<string, { loading: boolean }> };
      };
      return !state.assignments?.requests[assignmentScope(arg)]?.loading;
    },
  },
);
export const decideAssignment = createAppThunk(
  "assignments/decide",
  async (
    {
      projectId,
      taskId,
      body,
    }: { projectId: string; taskId: string; body: AssignmentDecision },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/tasks/{taskId}/assignment-decision",
        {
          params: { path: { projectId, taskId } },
          body,
        },
      ),
    ),
  { serializeError: serializeCommandError },
);

export const loadAssignmentOffer = createAppThunk(
  "assignments/loadOffer",
  async (
    { projectId, assignmentId }: { projectId: string; assignmentId: string },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET(
        "/projects/{projectId}/assignment-requests/{assignmentId}",
        { params: { path: { projectId, assignmentId } }, signal },
      ),
    ),
);
