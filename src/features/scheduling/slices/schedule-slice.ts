import {
  createTaskPackage,
  saveTaskForm,
} from "@/features/tasks/thunks/task-thunks";
import {
  moveTask,
  deleteTask,
} from "@/features/tasks/thunks/task-management-thunks";
import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { ScheduleState } from "../interfaces/schedule-state";
import {
  addScheduleDependency,
  calculateSchedule,
  deleteScheduleDependency,
  loadSchedule,
  loadScheduleItem,
  loadScheduleOverrides,
  loadScheduleRun,
  loadScheduleRuns,
  loadScheduleSettings,
  restoreScheduleInputs,
  updateProjectCalendar,
  updateProjectPlanning,
  updateScheduleInputs,
} from "../thunks/schedule-thunks";

const initialState: ScheduleState = {
  loaded: false,
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "scheduling",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (state) => ({
        ...initialState,
        version: state.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState)
      .addCase(changeProject, () => initialState);
    builder.addCase(loadScheduleRun.pending, (state, action) => {
      state.selectedRunRequest = action.meta.requestId;
      state.selectedRun = undefined;
    });
    builder.addCase(loadScheduleRun.fulfilled, (state, action) => {
      if (state.selectedRunRequest === action.meta.requestId)
        state.selectedRun = action.payload;
    });
    builder.addCase(loadScheduleRun.rejected, (state, action) => {
      if (state.selectedRunRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadScheduleItem.pending, (state, action) => {
      state.inspectorRequest = action.meta.requestId;
      state.inspected = undefined;
    });
    builder.addCase(loadScheduleItem.fulfilled, (state, action) => {
      if (state.inspectorRequest === action.meta.requestId)
        state.inspected = action.payload;
    });
    builder.addCase(loadScheduleItem.rejected, (state, action) => {
      if (state.inspectorRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadScheduleRuns.pending, (state, action) => {
      state.runRequest = action.meta.requestId;
    });
    builder.addCase(loadScheduleRuns.fulfilled, (state, action) => {
      if (state.runRequest === action.meta.requestId && state.settings)
        state.settings.runs = action.payload;
    });
    builder.addCase(loadScheduleRuns.rejected, (state, action) => {
      if (state.runRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadScheduleOverrides.pending, (state, action) => {
      state.overrideRequest = action.meta.requestId;
    });
    builder.addCase(loadScheduleOverrides.fulfilled, (state, action) => {
      if (state.overrideRequest === action.meta.requestId && state.settings)
        state.settings.overrides = action.payload;
    });
    builder.addCase(loadScheduleOverrides.rejected, (state, action) => {
      if (state.overrideRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadSchedule.pending, (state, action) => {
      if (state.projectId !== action.meta.arg.projectId) {
        state.projection = undefined;
        state.loaded = false;
      }
      state.projectId = action.meta.arg.projectId;
      state.loading = true;
      state.requestId = action.meta.requestId;
      state.error = undefined;
    });
    builder.addCase(loadSchedule.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.loaded = true;
      if (
        action.meta.arg.runId &&
        action.payload &&
        action.payload.runId !== action.meta.arg.runId
      ) {
        state.error =
          "The requested schedule run could not be verified. Refresh the schedule.";
        return;
      }
      if (
        action.meta.arg.offset &&
        (!action.payload ||
          !state.projection ||
          state.projectId !== action.meta.arg.projectId ||
          state.projection.nextOffset !== action.meta.arg.offset ||
          state.projection.runId !== action.payload.runId)
      ) {
        state.error =
          "The schedule run changed. Refresh the schedule before loading more.";
        return;
      }
      if (
        action.meta.arg.offset &&
        action.payload &&
        state.projection &&
        state.projection.runId === action.payload.runId
      ) {
        state.projection = {
          ...action.payload,
          items: [
            ...new Map(
              [...state.projection.items, ...action.payload.items].map(
                (item) => [item.id, item],
              ),
            ).values(),
          ],
          dependencies: [
            ...new Map(
              [
                ...state.projection.dependencies,
                ...action.payload.dependencies,
              ].map((edge) => [edge.id, edge]),
            ).values(),
          ],
        };
      } else state.projection = action.payload ?? undefined;
    });
    builder.addCase(loadSchedule.rejected, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.loading = false;
        state.error = action.error.message;
      }
    });
    builder.addCase(loadScheduleSettings.pending, (state, action) => {
      state.settingsRequest = action.meta.requestId;
      state.error = undefined;
    });
    builder.addCase(loadScheduleSettings.fulfilled, (state, action) => {
      if (state.settingsRequest === action.meta.requestId)
        state.settings = action.payload;
    });
    builder.addCase(loadScheduleSettings.rejected, (state, action) => {
      if (state.settingsRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(updateScheduleInputs.rejected, (state, action) => {
      state.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(
        updateScheduleInputs.fulfilled,
        createTaskPackage.fulfilled,
        saveTaskForm.fulfilled,
        moveTask.fulfilled,
        deleteTask.fulfilled,
      ),
      (state) => {
        state.version++;
        state.inspected = undefined;
        state.inspectorRequest = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        updateProjectPlanning.pending,
        updateProjectCalendar.pending,
        calculateSchedule.pending,
        addScheduleDependency.pending,
        deleteScheduleDependency.pending,
        restoreScheduleInputs.pending,
      ),
      (state, action) => {
        state.saving = true;
        state.mutationRequest = action.meta.requestId;
        state.error = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        updateProjectPlanning.fulfilled,
        updateProjectCalendar.fulfilled,
        calculateSchedule.fulfilled,
        addScheduleDependency.fulfilled,
        deleteScheduleDependency.fulfilled,
        restoreScheduleInputs.fulfilled,
      ),
      (state, action) => {
        if (state.mutationRequest === action.meta.requestId) {
          state.saving = false;
          state.version++;
          state.inspected = undefined;
          state.inspectorRequest = undefined;
        }
      },
    );
    builder.addMatcher(
      isAnyOf(
        updateProjectPlanning.rejected,
        updateProjectCalendar.rejected,
        calculateSchedule.rejected,
        addScheduleDependency.rejected,
        deleteScheduleDependency.rejected,
        restoreScheduleInputs.rejected,
      ),
      (state, action) => {
        if (state.mutationRequest === action.meta.requestId) {
          state.saving = false;
          state.error = action.error.message;
        }
      },
    );
  },
});
export default slice.reducer;
