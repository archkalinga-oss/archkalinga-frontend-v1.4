import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
import type { ScheduleState } from "../interfaces/schedule-state";
export const loadSchedule = createAppThunk(
  "scheduling/loadSchedule",
  async (
    {
      projectId,
      offset = 0,
      runId,
    }: { projectId: string; offset?: number; runId?: string },
    { extra, signal, getState },
  ) => {
    const current = (getState() as { scheduling: ScheduleState }).scheduling;
    const pinnedRun = offset ? current.projection?.runId : runId;
    const result = apiData(
      await extra.client.GET("/projects/{projectId}/schedule/gantt", {
        params: {
          path: { projectId },
          query: { offset, limit: 100, runId: pinnedRun },
        },
        signal,
      }),
    );
    return "algorithmVersion" in result ? result : null;
  },
  {
    condition: ({ projectId, offset = 0, runId }, { getState }) => {
      if (!offset) return true;
      const state = (getState() as { scheduling: ScheduleState }).scheduling;
      return (
        !state.loading &&
        state.projectId === projectId &&
        !!state.projection?.hasMore &&
        state.projection.nextOffset === offset &&
        (!runId || runId === state.projection.runId)
      );
    },
  },
);
type Input =
  operations["ScheduleItemsController_override"]["requestBody"]["content"]["application/json"];
export const updateScheduleInputs = createAppThunk(
  "scheduling/updateScheduleInputs",
  async (
    {
      projectId,
      id,
      body,
      kind = "task",
    }: {
      projectId: string;
      id: string;
      body: Input;
      kind?: "task" | "checklist";
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PUT(
        "/projects/{projectId}/schedule/items/{kind}/{id}",
        { params: { path: { projectId, kind, id } }, body },
      ),
    ),
);
export const loadScheduleSettings = createAppThunk(
  "scheduling/loadScheduleSettings",
  async (projectId: string, { extra, signal }) => {
    const [calendar, runs, overrides, dependencies] = await Promise.all([
      extra.client
        .GET("/projects/{projectId}/schedule/calendar", {
          params: { path: { projectId } },
          signal,
        })
        .then(apiData),
      extra.client
        .GET("/projects/{projectId}/schedule/runs", {
          params: { path: { projectId } },
          signal,
        })
        .then(apiData),
      extra.client
        .GET("/projects/{projectId}/schedule/overrides", {
          params: { path: { projectId } },
          signal,
        })
        .then(apiData),
      extra.client
        .GET("/projects/{projectId}/dependencies", {
          params: { path: { projectId } },
          signal,
        })
        .then(apiData),
    ]);
    return { calendar, runs, overrides, dependencies };
  },
);
export const updateProjectPlanning = createAppThunk(
  "scheduling/updateProjectPlanning",
  async (
    {
      projectId,
      body,
    }: {
      projectId: string;
      body: operations["SchedulePlanningController_planning"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PUT("/projects/{projectId}/schedule/planning", {
        params: { path: { projectId } },
        body,
      }),
    ),
);
export const updateProjectCalendar = createAppThunk(
  "scheduling/updateProjectCalendar",
  async (
    {
      projectId,
      body,
    }: {
      projectId: string;
      body: operations["SchedulePlanningController_calendar"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.PUT("/projects/{projectId}/schedule/calendar", {
        params: { path: { projectId } },
        body,
      }),
    ),
);
export const calculateSchedule = createAppThunk(
  "scheduling/calculateSchedule",
  async (
    {
      projectId,
      body,
    }: {
      projectId: string;
      body: operations["SchedulePlanningController_calculate"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST("/projects/{projectId}/schedule/runs", {
        params: { path: { projectId } },
        body,
      }),
    ),
);
export const addScheduleDependency = createAppThunk(
  "scheduling/addScheduleDependency",
  async (
    {
      projectId,
      kind,
      body,
    }: {
      projectId: string;
      kind: "task" | "checklist";
      body: operations["ScheduleItemsController_dependency"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/schedule/dependencies/{kind}",
        { params: { path: { projectId, kind } }, body },
      ),
    ),
);
export const deleteScheduleDependency = createAppThunk(
  "scheduling/deleteScheduleDependency",
  async (
    {
      projectId,
      kind,
      id,
      body,
    }: {
      projectId: string;
      kind: "task" | "checklist";
      id: string;
      body: operations["ScheduleItemsController_removeDependency"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.DELETE(
        "/projects/{projectId}/schedule/dependencies/{kind}/{id}",
        { params: { path: { projectId, kind, id } }, body },
      ),
    ),
);
export const restoreScheduleInputs = createAppThunk(
  "scheduling/restoreScheduleInputs",
  async (
    {
      projectId,
      eventId,
      body,
    }: {
      projectId: string;
      eventId: string;
      body: operations["ScheduleItemsController_restore"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) =>
    apiData(
      await extra.client.POST(
        "/projects/{projectId}/schedule/overrides/{eventId}/restore",
        { params: { path: { projectId, eventId } }, body },
      ),
    ),
);

export const loadScheduleItem = createAppThunk(
  "scheduling/loadScheduleItem",
  async (
    {
      projectId,
      kind,
      id,
      runId,
    }: {
      projectId: string;
      kind: "task" | "checklist";
      id: string;
      runId?: string;
    },
    { extra, signal },
  ) => {
    if (!runId)
      throw new Error("Select a schedule run before inspecting its work.");
    return apiData(
      await extra.client.GET(
        "/projects/{projectId}/schedule/items/{kind}/{id}",
        { params: { path: { projectId, kind, id }, query: { runId } }, signal },
      ),
    );
  },
);
export const loadScheduleRuns = createAppThunk(
  "scheduling/loadScheduleRuns",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/schedule/runs", {
        params: { path: { projectId }, query: { offset } },
        signal,
      }),
    ),
);
export const loadScheduleOverrides = createAppThunk(
  "scheduling/loadScheduleOverrides",
  async (
    { projectId, offset = 0 }: { projectId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/schedule/overrides", {
        params: { path: { projectId }, query: { offset } },
        signal,
      }),
    ),
);

export const loadScheduleRun = createAppThunk(
  "scheduling/loadScheduleRun",
  async (
    { projectId, runId }: { projectId: string; runId: string },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/projects/{projectId}/schedule/runs/{runId}", {
        params: { path: { projectId, runId } },
        signal,
      }),
    ),
);
