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
      const dispatch = api.dispatch as ThunkDispatch<
        RootState,
        Transport,
        UnknownAction
      >;
      // Detailed tasks include source records; refresh every cached detail because
      // a leaf change can affect all ancestors and independent critical paths.
      const requests: Promise<unknown>[] = [
        dispatch(loadProject(projectId)),
        dispatch(loadProjectSummary(projectId)),
      ];
      for (const taskId of Object.keys(state.tasks.taskChecklistIds))
        requests.push(dispatch(loadTask({ projectId, taskId })));
      if (state.tasks.tree.total !== undefined)
        requests.push(dispatch(loadProjectTasks({ projectId })));
      await Promise.allSettled(requests);
    },
  });
  return listener;
}
