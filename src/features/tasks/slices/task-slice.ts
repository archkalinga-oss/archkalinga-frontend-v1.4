import {
  updateScheduleInputs,
  updateProjectCalendar,
  updateProjectPlanning,
  addScheduleDependency,
  deleteScheduleDependency,
  restoreScheduleInputs,
  calculateSchedule,
} from "@/features/scheduling/thunks/schedule-thunks";
import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskState } from "../interfaces/task-state";
import type { QueryState, TaskDetail } from "../interfaces/task-types";
import {
  changeTaskReportee,
  deleteTask,
  loadChecklistHistory,
  loadSubmissionDetails,
  moveTask,
  removeTaskReportee,
  reopenTask,
  saveReviewNote,
} from "../thunks/task-management-thunks";
import {
  commandChecklist,
  createTaskPackage,
  loadAssignmentMembers,
  loadChecklistBoard,
  loadProjectTasks,
  loadTask,
  loadTaskChoices,
  saveTaskForm,
} from "../thunks/task-thunks";
import { checklistActionMessage } from "../utils/checklist-workflow";
export const emptyQuery = (): QueryState => ({
  ids: [],
  loading: false,
  hasMore: false,
  nextOffset: null,
});

export const initialTaskState: TaskState = {
  mindmapExpandedByProject: {},
  choices: {},
  history: [],
  historyLoading: false,
  historyHasMore: false,
  members: null,
  entities: {},
  checklists: {},
  taskChecklistIds: {},
  tree: emptyQuery(),
  board: emptyQuery(),
  detailRequests: {},
  detailLoading: {},
  detailErrors: {},
  detailDenied: {},
  saving: false,
  version: 0,
};
function saveDetail(state: TaskState, task: TaskDetail) {
  const { checklist, ...entity } = task;
  state.entities[task.id] = { ...state.entities[task.id], ...entity };
  state.taskChecklistIds[task.id] = checklist.map((i) => i.id);
  for (const item of checklist) state.checklists[item.id] = item;
}
const taskSlice = createSlice({
  name: "tasks",
  initialState: initialTaskState,
  reducers: {
    setMindmapExpanded(
      state,
      action: PayloadAction<{ projectId: string; nodeIds: string[] }>,
    ) {
      state.mindmapExpandedByProject[action.payload.projectId] = [
        ...new Set(action.payload.nodeIds),
      ];
    },
    clearFeedback(state) {
      state.error = undefined;
      state.notice = undefined;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadChecklistHistory.pending, (state, action) => {
      if (state.historyItemId !== action.meta.arg.itemId) state.history = [];
      state.historyRequest = action.meta.requestId;
      state.historyItemId = action.meta.arg.itemId;
      state.historyLoading = true;
      state.historyError = undefined;
      state.error = undefined;
    });
    builder.addCase(loadChecklistHistory.fulfilled, (state, action) => {
      if (state.historyRequest !== action.meta.requestId) return;
      state.historyLoading = false;
      state.historyHasMore = action.payload.length === 30;
      state.history = action.meta.arg.offset
        ? [...state.history, ...action.payload]
        : action.payload;
    });
    builder.addCase(loadChecklistHistory.rejected, (state, action) => {
      if (state.historyRequest !== action.meta.requestId) return;
      state.historyLoading = false;
      if (!action.meta.aborted) state.historyError = action.error.message;
    });
    builder.addCase(loadSubmissionDetails.pending, (state, action) => {
      state.submissionRequest = action.meta.requestId;
      state.submissionTarget = action.meta.arg.submissionId;
      state.submissionError = undefined;
    });
    builder.addCase(loadSubmissionDetails.fulfilled, (state, action) => {
      if (state.submissionRequest !== action.meta.requestId) return;
      state.submissionRequest = undefined;
      const submission = state.history.find(
        (row) => row.id === action.meta.arg.submissionId,
      );
      if (!submission) return;
      const next =
        action.payload.length === 100
          ? (action.meta.arg.offset ?? 0) + 100
          : null;
      if (action.meta.arg.kind === "evidence") {
        for (const row of action.payload) {
          if (
            "displayName" in row &&
            !submission.evidence.some((file) => file.id === row.id)
          )
            submission.evidence.push(row);
        }
        submission.evidencePage.nextOffset = next;
      } else {
        for (const row of action.payload) {
          if (
            "body" in row &&
            !submission.notes.some((note) => note.id === row.id)
          )
            submission.notes.push(row);
        }
        submission.notesPage.nextOffset = next;
      }
    });
    builder.addCase(loadSubmissionDetails.rejected, (state, action) => {
      if (state.submissionRequest !== action.meta.requestId) return;
      state.submissionRequest = undefined;
      if (!action.meta.aborted) state.submissionError = action.error.message;
    });

    builder
      .addCase(clearUserData, () => initialTaskState)
      .addCase(clearAuthorizedViews, (state) => ({
        ...initialTaskState,
        version: state.version + 1,
        mindmapExpandedByProject: state.mindmapExpandedByProject,
      }))
      .addCase(changeWorkspace, (state) => ({
        ...initialTaskState,
        mindmapExpandedByProject: state.mindmapExpandedByProject,
      }))
      .addCase(changeProject, (state) => ({
        ...initialTaskState,
        mindmapExpandedByProject: state.mindmapExpandedByProject,
      }));
    builder.addCase(loadProjectTasks.pending, (state, action) => {
      state.tree.requestKey = JSON.stringify([
        action.meta.arg.projectId,
        action.meta.arg.offset ?? 0,
        action.meta.arg.search ?? "",
      ]);
      state.tree.requestId = action.meta.requestId;
      state.tree.loading = true;
      state.tree.error = undefined;
    });
    builder.addCase(loadProjectTasks.fulfilled, (state, action) => {
      if (state.tree.requestId !== action.meta.requestId) return;
      for (const item of action.payload.items)
        state.entities[item.id] = {
          ...state.entities[item.id],
          ...item,
          parentTaskId: item.parent?.id ?? null,
        };
      const ids = action.payload.items.map((t) => t.id);
      state.tree.ids = action.meta.arg.offset
        ? [...new Set([...state.tree.ids, ...ids])]
        : ids;
      state.tree.loading = false;
      state.tree.hasMore = false;
      state.tree.nextOffset = state.tree.hasMore
        ? (action.meta.arg.offset ?? 0) + ids.length
        : null;
    });
    builder.addCase(loadProjectTasks.rejected, (state, action) => {
      if (state.tree.requestId === action.meta.requestId) {
        state.tree.loading = false;
        state.tree.error = action.error.message;
      }
    });
    builder.addCase(loadTaskChoices.pending, (state, action) => {
      const key = `${action.meta.arg.offset ?? 0}:${action.meta.arg.search ?? ""}`;
      state.choices[key] = {
        ...emptyQuery(),
        requestId: action.meta.requestId,
        loading: true,
      };
    });
    builder.addCase(loadTaskChoices.fulfilled, (state, action) => {
      const query =
        state.choices[
          `${action.meta.arg.offset ?? 0}:${action.meta.arg.search ?? ""}`
        ];
      if (query?.requestId !== action.meta.requestId) return;
      for (const item of action.payload.items) {
        const old = state.entities[item.id];
        if (!old?.revision || old.revision <= item.revision)
          state.entities[item.id] = { ...old, ...item };
      }
      query.ids = action.payload.items.map((item) => item.id);
      query.total = action.payload.total;
      query.loading = false;
    });
    builder.addCase(loadTaskChoices.rejected, (state, action) => {
      const query =
        state.choices[
          `${action.meta.arg.offset ?? 0}:${action.meta.arg.search ?? ""}`
        ];
      if (query?.requestId !== action.meta.requestId) return;
      query.loading = false;
      query.error = action.error.message;
    });
    builder.addCase(loadChecklistBoard.pending, (state, action) => {
      state.board.requestKey = JSON.stringify([
        action.meta.arg.projectId,
        action.meta.arg.offset ?? 0,
      ]);
      state.board.requestId = action.meta.requestId;
      state.board.loading = true;
      state.board.error = undefined;
    });
    builder.addCase(loadChecklistBoard.fulfilled, (state, action) => {
      if (state.board.requestId !== action.meta.requestId) return;
      for (const item of action.payload.items) {
        state.checklists[item.id] = item;
        state.entities[item.task.id] = {
          ...state.entities[item.task.id],
          ...item.task,
        };
      }
      const ids = action.payload.items.map((i) => i.id);
      state.board.ids = action.meta.arg.offset
        ? [...new Set([...state.board.ids, ...ids])]
        : ids;
      state.board.loading = false;
      state.board.hasMore = action.payload.hasMore;
      state.board.nextOffset = action.payload.nextOffset;
      state.board.total = action.payload.total;
    });
    builder.addCase(loadChecklistBoard.rejected, (state, action) => {
      if (state.board.requestId === action.meta.requestId) {
        state.board.loading = false;
        state.board.error = action.error.message;
      }
    });
    builder.addCase(loadTask.pending, (state, action) => {
      state.detailRequests[action.meta.arg.taskId] = action.meta.requestId;
      state.detailLoading[action.meta.arg.taskId] = true;
      state.detailErrors[action.meta.arg.taskId] = undefined;
      state.detailDenied[action.meta.arg.taskId] = undefined;
    });
    builder.addCase(loadTask.fulfilled, (state, action) => {
      if (
        state.detailRequests[action.meta.arg.taskId] !== action.meta.requestId
      )
        return;
      saveDetail(state, action.payload);
      state.detailLoading[action.meta.arg.taskId] = false;
    });
    builder.addCase(loadTask.rejected, (state, action) => {
      if (
        state.detailRequests[action.meta.arg.taskId] !== action.meta.requestId
      )
        return;
      state.detailLoading[action.meta.arg.taskId] = false;
      state.detailErrors[action.meta.arg.taskId] = action.error.message;
      state.detailDenied[action.meta.arg.taskId] =
        action.error.code === "ACCESS_LOST";
      if (state.detailDenied[action.meta.arg.taskId]) {
        const taskId = action.meta.arg.taskId;
        for (const id of state.taskChecklistIds[taskId] ?? [])
          delete state.checklists[id];
        delete state.taskChecklistIds[taskId];
        delete state.entities[taskId];
      }
    });
    builder.addCase(loadAssignmentMembers.fulfilled, (state, action) => {
      if (state.memberRequest === action.meta.requestId)
        state.members = action.payload;
    });
    builder.addCase(loadAssignmentMembers.rejected, (state, action) => {
      if (state.memberRequest === action.meta.requestId)
        state.memberError = action.error.message;
    });
    builder.addCase(loadAssignmentMembers.pending, (state, action) => {
      state.memberError = undefined;
      state.memberRequest = action.meta.requestId;
    });
    builder.addCase(createTaskPackage.pending, (state, action) => {
      state.saving = true;
      state.mutationRequest = action.meta.requestId;
      state.error = undefined;
    });
    builder.addCase(createTaskPackage.fulfilled, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      if (action.payload.current) saveDetail(state, action.payload.current);
      state.saving = false;
      state.version++;
      state.notice = "Task package created";
    });
    builder.addCase(createTaskPackage.rejected, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      state.saving = false;
      state.error = action.error.message;
    });
    builder.addCase(saveTaskForm.pending, (state, action) => {
      state.saving = true;
      state.mutationRequest = action.meta.requestId;
      state.error = undefined;
    });
    builder.addCase(saveTaskForm.fulfilled, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      if (action.payload.current) saveDetail(state, action.payload.current);
      state.saving = false;
      state.version++;
      state.notice = "Task saved";
    });
    builder.addCase(saveTaskForm.rejected, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      state.saving = false;
      state.error = action.error.message;
    });
    builder.addCase(commandChecklist.pending, (state, action) => {
      state.saving = true;
      state.mutationRequest = action.meta.requestId;
      state.error = undefined;
      state.notice = undefined;
    });
    builder.addCase(commandChecklist.fulfilled, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      const current = action.payload.current;
      const old = state.checklists[current.id];
      if (old)
        state.checklists[current.id] = { ...old, ...current, capabilities: [] };
      const progress = action.payload.taskProgress;
      if (progress && state.entities[current.taskId]) {
        state.entities[current.taskId].stage = progress.stage;
        state.entities[current.taskId].percent = progress.percent;
      }
      state.saving = false;
      state.version++;
      state.notice = checklistActionMessage(action.meta.arg.body.action);
    });
    builder.addCase(commandChecklist.rejected, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      state.saving = false;
      state.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(
        updateScheduleInputs.fulfilled,
        updateProjectCalendar.fulfilled,
        updateProjectPlanning.fulfilled,
        addScheduleDependency.fulfilled,
        deleteScheduleDependency.fulfilled,
        restoreScheduleInputs.fulfilled,
        calculateSchedule.fulfilled,
      ),
      (state) => {
        state.version++;
      },
    );
    builder.addMatcher(
      isAnyOf(
        moveTask.pending,
        deleteTask.pending,
        changeTaskReportee.pending,
        removeTaskReportee.pending,
        reopenTask.pending,
        saveReviewNote.pending,
      ),
      (state, action) => {
        state.mutationRequest = action.meta.requestId;
        state.saving = true;
        state.error = undefined;
        state.notice = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        moveTask.fulfilled,
        deleteTask.fulfilled,
        changeTaskReportee.fulfilled,
        removeTaskReportee.fulfilled,
        reopenTask.fulfilled,
        saveReviewNote.fulfilled,
      ),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.version++;
        state.notice = "Task work updated";
      },
    );
    builder.addMatcher(
      isAnyOf(
        moveTask.rejected,
        deleteTask.rejected,
        changeTaskReportee.rejected,
        removeTaskReportee.rejected,
        reopenTask.rejected,
        saveReviewNote.rejected,
      ),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.error = action.error.message;
      },
    );
  },
});
export const { clearFeedback, setMindmapExpanded } = taskSlice.actions;
export default taskSlice.reducer;
