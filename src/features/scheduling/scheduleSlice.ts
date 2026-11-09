import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import {
  loadScheduleRun,
  loadSchedule,
  loadScheduleItem,
  loadScheduleRuns,
  loadScheduleOverrides,
  updateScheduleInputs,
  loadScheduleSettings,
  updateProjectPlanning,
  updateProjectCalendar,
  calculateSchedule,
  addScheduleDependency,
  deleteScheduleDependency,
  restoreScheduleInputs,
} from "./scheduleThunks";
import { clearUserData, changeProject, changeWorkspace } from "@/store/events";
type State = {
  selectedRun?: components["schemas"]["SchedulingController_run"];
  selectedRunRequest?: string;
  inspected?: components["schemas"]["SchedulingController_item"];
  inspectorRequest?: string;
  runRequest?: string;
  overrideRequest?: string;
  settings?: {
    calendar: components["schemas"]["SchedulePlanningController_currentCalendar"];
    runs: components["schemas"]["SchedulingController_runs"];
    overrides: components["schemas"]["SchedulingController_overrides"];
    dependencies: components["schemas"]["CollaborationController_dependencies"];
  };
  settingsRequest?: string;
  mutationRequest?: string;
  saving: boolean;
  version: number;
  projection?: Extract<
    components["schemas"]["SchedulingController_gantt"],
    { runId: string }
  >;
  requestId?: string;
  loading: boolean;
  error?: string;
};
const initialState: State = { loading: false, saving: false, version: 0 };
const slice = createSlice({
  name: "scheduling",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialState,
        version: s.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState)
      .addCase(changeProject, () => initialState);
    b.addCase(loadScheduleRun.pending, (s, a) => {
      s.selectedRunRequest = a.meta.requestId;
      s.selectedRun = undefined;
    });
    b.addCase(loadScheduleRun.fulfilled, (s, a) => {
      if (s.selectedRunRequest === a.meta.requestId) s.selectedRun = a.payload;
    });
    b.addCase(loadScheduleRun.rejected, (s, a) => {
      if (s.selectedRunRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadScheduleItem.pending, (s, a) => {
      s.inspectorRequest = a.meta.requestId;
      s.inspected = undefined;
    });
    b.addCase(loadScheduleItem.fulfilled, (s, a) => {
      if (s.inspectorRequest === a.meta.requestId) s.inspected = a.payload;
    });
    b.addCase(loadScheduleItem.rejected, (s, a) => {
      if (s.inspectorRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadScheduleRuns.pending, (s, a) => {
      s.runRequest = a.meta.requestId;
    });
    b.addCase(loadScheduleRuns.fulfilled, (s, a) => {
      if (s.runRequest === a.meta.requestId && s.settings)
        s.settings.runs = a.payload;
    });
    b.addCase(loadScheduleRuns.rejected, (s, a) => {
      if (s.runRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadScheduleOverrides.pending, (s, a) => {
      s.overrideRequest = a.meta.requestId;
    });
    b.addCase(loadScheduleOverrides.fulfilled, (s, a) => {
      if (s.overrideRequest === a.meta.requestId && s.settings)
        s.settings.overrides = a.payload;
    });
    b.addCase(loadScheduleOverrides.rejected, (s, a) => {
      if (s.overrideRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadSchedule.pending, (s, a) => {
      s.loading = true;
      s.requestId = a.meta.requestId;
      s.error = undefined;
    });
    b.addCase(loadSchedule.fulfilled, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.loading = false;
      if (
        a.meta.arg.offset &&
        (!a.payload || !s.projection || s.projection.runId !== a.payload.runId)
      ) {
        s.error =
          "The schedule run changed. Refresh the schedule before loading more.";
        return;
      }
      if (
        a.meta.arg.offset &&
        a.payload &&
        s.projection &&
        s.projection.runId === a.payload.runId
      ) {
        s.projection = {
          ...a.payload,
          items: [
            ...new Map(
              [...s.projection.items, ...a.payload.items].map((item) => [
                item.id,
                item,
              ]),
            ).values(),
          ],
          dependencies: [
            ...new Map(
              [...s.projection.dependencies, ...a.payload.dependencies].map(
                (edge) => [edge.id, edge],
              ),
            ).values(),
          ],
        };
      } else s.projection = a.payload ?? undefined;
    });
    b.addCase(loadSchedule.rejected, (s, a) => {
      if (s.requestId === a.meta.requestId) {
        s.loading = false;
        s.error = a.error.message;
      }
    });
    b.addCase(loadScheduleSettings.pending, (s, a) => {
      s.settingsRequest = a.meta.requestId;
      s.error = undefined;
    });
    b.addCase(loadScheduleSettings.fulfilled, (s, a) => {
      if (s.settingsRequest === a.meta.requestId) s.settings = a.payload;
    });
    b.addCase(loadScheduleSettings.rejected, (s, a) => {
      if (s.settingsRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(updateScheduleInputs.rejected, (s, a) => {
      s.error = a.error.message;
    });
    b.addMatcher(
      isAnyOf(
        updateProjectPlanning.pending,
        updateProjectCalendar.pending,
        calculateSchedule.pending,
        addScheduleDependency.pending,
        deleteScheduleDependency.pending,
        restoreScheduleInputs.pending,
      ),
      (s, a) => {
        s.saving = true;
        s.mutationRequest = a.meta.requestId;
        s.error = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        updateProjectPlanning.fulfilled,
        updateProjectCalendar.fulfilled,
        calculateSchedule.fulfilled,
        addScheduleDependency.fulfilled,
        deleteScheduleDependency.fulfilled,
        restoreScheduleInputs.fulfilled,
      ),
      (s, a) => {
        if (s.mutationRequest === a.meta.requestId) {
          s.saving = false;
          s.version++;
        }
      },
    );
    b.addMatcher(
      isAnyOf(
        updateProjectPlanning.rejected,
        updateProjectCalendar.rejected,
        calculateSchedule.rejected,
        addScheduleDependency.rejected,
        deleteScheduleDependency.rejected,
        restoreScheduleInputs.rejected,
      ),
      (s, a) => {
        if (s.mutationRequest === a.meta.requestId) {
          s.saving = false;
          s.error = a.error.message;
        }
      },
    );
  },
});
export default slice.reducer;
