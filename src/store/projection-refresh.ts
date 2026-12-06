import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import {
  loadProject,
  loadProjectSummary,
} from "@/features/projects/thunks/project-thunks";
import {
  commandChecklist,
  createTaskPackage,
  saveTaskForm,
  loadTask,
  loadProjectTasks,
} from "@/features/tasks/thunks/task-thunks";
import {
  reopenTask,
  moveTask,
  deleteTask,
} from "@/features/tasks/thunks/task-management-thunks";
import {
  updateScheduleInputs,
  updateProjectCalendar,
  updateProjectPlanning,
  addScheduleDependency,
  deleteScheduleDependency,
  restoreScheduleInputs,
  calculateSchedule,
} from "@/features/scheduling/thunks/schedule-thunks";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import type { Transport } from "@/shared/api/client";
import type { RootState } from "./store";

/** Refresh cached project/ancestor facts after writes; never start a calculation for a workflow action. */
export function createProjectionRefresh() {
  const listener = createListenerMiddleware();
  const pendingProjects = new Set<string>();
  let refreshing = false;
  listener.startListening({
    matcher: isAnyOf(
      commandChecklist.fulfilled,
      createTaskPackage.fulfilled,
      saveTaskForm.fulfilled,
      reopenTask.fulfilled,
      moveTask.fulfilled,
      deleteTask.fulfilled,
      updateScheduleInputs.fulfilled,
      updateProjectCalendar.fulfilled,
      updateProjectPlanning.fulfilled,
      addScheduleDependency.fulfilled,
      deleteScheduleDependency.fulfilled,
      restoreScheduleInputs.fulfilled,
      calculateSchedule.fulfilled,
    ),
    effect: async (action, api) => {
      const state = api.getState() as RootState;
      const projectId = (action.meta as { arg: { projectId: string } }).arg
        .projectId;
      if (state.projects.current?.id !== projectId) return;
      pendingProjects.add(projectId);
      if (refreshing) return;
      refreshing = true;
      const dispatch = api.dispatch as ThunkDispatch<
        RootState,
        Transport,
        UnknownAction
      >;
      try {
        while (pendingProjects.size) {
          const projectId = pendingProjects.values().next().value!;
          pendingProjects.delete(projectId);
          const state = api.getState() as RootState;
          if (state.projects.current?.id !== projectId) continue;
          // Preserve successor warnings as well as ancestor progress. Complete/reopen
          // can change unrelated cached advisories without recalculating schedule dates.
          // Bursts share one in-flight batch and one subsequent current-state read.
          const requests: Promise<unknown>[] = [
            dispatch(loadProject(projectId)),
            dispatch(loadProjectSummary(projectId)),
          ];
          for (const taskId of Object.keys(state.tasks.taskChecklistIds))
            requests.push(dispatch(loadTask({ projectId, taskId })));
          if (state.tasks.tree.total !== undefined)
            requests.push(dispatch(loadProjectTasks({ projectId })));
          await Promise.allSettled(requests);
        }
      } finally {
        refreshing = false;
      }
    },
  });
  return listener;
}
