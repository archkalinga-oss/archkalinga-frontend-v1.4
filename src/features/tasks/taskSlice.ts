import { checklistActionMessage } from "./checklist-workflow";
import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { Task, Checklist, QueryState, TaskDetail } from "./taskTypes";
import {
  loadProjectTasks,
  loadTaskChoices,
  loadChecklistBoard,
  loadTask,
  commandChecklist,
  createTaskPackage,
  saveTaskForm,
  loadAssignmentMembers,
} from "./taskThunks";
import { updateScheduleInputs } from "@/features/scheduling/scheduleThunks";
import { clearUserData, changeProject, changeWorkspace } from "@/store/events";
export const emptyQuery = (): QueryState => ({
  ids: [],
  loading: false,
  hasMore: false,
  nextOffset: null,
});
import {
  moveTask,
  deleteTask,
  changeTaskReportee,
  removeTaskReportee,
  reopenTask,
  loadChecklistHistory,
  loadSubmissionDetails,
  saveReviewNote,
} from "./taskManagementThunks";
type State = {
  choices: Record<number, QueryState>;
  history: import("@/shared/api/schema").components["schemas"]["ChecklistController_history"];
  historyRequest?: string;
  historyItemId?: string;
  historyLoading: boolean;
  historyError?: string;
  submissionRequest?: string;
  submissionDetails?: import("@/shared/api/schema").components["schemas"]["ChecklistController_historyPage"];
  memberRequest?: string;
  memberError?: string;
  members:
    | import("@/shared/api/schema").components["schemas"]["ProjectsMembersController_assignmentMembers"]
    | null;
  entities: Record<string, Task>;
  checklists: Record<string, Checklist>;
  taskChecklistIds: Record<string, string[]>;
  tree: QueryState;
  board: QueryState;
  detailRequests: Record<string, string>;
  detailLoading: Record<string, boolean>;
  detailErrors: Record<string, string | undefined>;
  mutationRequest?: string;
  saving: boolean;
  error?: string;
  notice?: string;
  version: number;
};
export const initialTaskState: State = {
  choices: {},
  history: [],
  historyLoading: false,
  members: null,
  entities: {},
  checklists: {},
  taskChecklistIds: {},
  tree: emptyQuery(),
  board: emptyQuery(),
  detailRequests: {},
  detailLoading: {},
  detailErrors: {},
  saving: false,
  version: 0,
};
function saveDetail(s: State, task: TaskDetail) {
  const { checklist, ...entity } = task;
  s.entities[task.id] = { ...s.entities[task.id], ...entity };
  s.taskChecklistIds[task.id] = checklist.map((i) => i.id);
  for (const item of checklist) s.checklists[item.id] = item;
}
const taskSlice = createSlice({
  name: "tasks",
  initialState: initialTaskState,
  reducers: {
    clearFeedback(s) {
      s.error = undefined;
      s.notice = undefined;
    },
  },
  extraReducers: (b) => {
    b.addCase(loadChecklistHistory.pending, (s, a) => {
      s.historyRequest = a.meta.requestId;
      s.historyItemId = a.meta.arg.itemId;
      s.historyLoading = true;
      s.historyError = undefined;
      s.error = undefined;
      if (!a.meta.arg.offset) s.history = [];
    });
    b.addCase(loadChecklistHistory.fulfilled, (s, a) => {
      if (s.historyRequest !== a.meta.requestId) return;
      s.historyLoading = false;
      s.history = a.meta.arg.offset ? [...s.history, ...a.payload] : a.payload;
    });
    b.addCase(loadChecklistHistory.rejected, (s, a) => {
      if (s.historyRequest !== a.meta.requestId) return;
      s.historyLoading = false;
      if (!a.meta.aborted) s.historyError = a.error.message;
    });
    b.addCase(loadSubmissionDetails.pending, (s, a) => {
      s.submissionRequest = a.meta.requestId;
      s.submissionDetails = undefined;
    });
    b.addCase(loadSubmissionDetails.fulfilled, (s, a) => {
      if (s.submissionRequest === a.meta.requestId)
        s.submissionDetails = a.payload;
    });
    b.addCase(loadSubmissionDetails.rejected, (s, a) => {
      if (s.submissionRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(updateScheduleInputs.fulfilled, (s) => {
      s.version++;
    });
    b.addCase(clearUserData, () => initialTaskState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialTaskState,
        version: s.version + 1,
      }))
      .addCase(changeWorkspace, () => initialTaskState)
      .addCase(changeProject, () => initialTaskState);
    b.addCase(loadProjectTasks.pending, (s, a) => {
      s.tree.requestId = a.meta.requestId;
      s.tree.loading = true;
      s.tree.error = undefined;
    });
    b.addCase(loadProjectTasks.fulfilled, (s, a) => {
      if (s.tree.requestId !== a.meta.requestId) return;
      for (const item of a.payload.items)
        s.entities[item.id] = {
          ...s.entities[item.id],
          ...item,
          parentTaskId: item.parent?.id ?? null,
        };
      const ids = a.payload.items.map((t) => t.id);
      s.tree.ids = a.meta.arg.offset
        ? [...new Set([...s.tree.ids, ...ids])]
        : ids;
      s.tree.loading = false;
      s.tree.hasMore = false;
      s.tree.nextOffset = s.tree.hasMore
        ? (a.meta.arg.offset ?? 0) + ids.length
        : null;
    });
    b.addCase(loadProjectTasks.rejected, (s, a) => {
      if (s.tree.requestId === a.meta.requestId) {
        s.tree.loading = false;
        s.tree.error = a.error.message;
      }
    });
    b.addCase(loadTaskChoices.pending, (s, a) => {
      const offset = a.meta.arg.offset ?? 0;
      s.choices[offset] = {
        ...emptyQuery(),
        requestId: a.meta.requestId,
        loading: true,
      };
    });
    b.addCase(loadTaskChoices.fulfilled, (s, a) => {
      const query = s.choices[a.meta.arg.offset ?? 0];
      if (query?.requestId !== a.meta.requestId) return;
      for (const item of a.payload.items) {
        const old = s.entities[item.id];
        if (!old?.revision || old.revision <= item.revision)
          s.entities[item.id] = { ...old, ...item };
      }
      query.ids = a.payload.items.map((item) => item.id);
      query.total = a.payload.total;
      query.loading = false;
    });
    b.addCase(loadTaskChoices.rejected, (s, a) => {
      const query = s.choices[a.meta.arg.offset ?? 0];
      if (query?.requestId !== a.meta.requestId) return;
      query.loading = false;
      query.error = a.error.message;
    });
    b.addCase(loadChecklistBoard.pending, (s, a) => {
      s.board.requestId = a.meta.requestId;
      s.board.loading = true;
      s.board.error = undefined;
    });
    b.addCase(loadChecklistBoard.fulfilled, (s, a) => {
      if (s.board.requestId !== a.meta.requestId) return;
      for (const item of a.payload.items) {
        s.checklists[item.id] = item;
        s.entities[item.task.id] = {
          ...s.entities[item.task.id],
          ...item.task,
        };
      }
      const ids = a.payload.items.map((i) => i.id);
      s.board.ids = a.meta.arg.offset
        ? [...new Set([...s.board.ids, ...ids])]
        : ids;
      s.board.loading = false;
      s.board.hasMore = a.payload.hasMore;
      s.board.nextOffset = a.payload.nextOffset;
      s.board.total = a.payload.total;
    });
    b.addCase(loadChecklistBoard.rejected, (s, a) => {
      if (s.board.requestId === a.meta.requestId) {
        s.board.loading = false;
        s.board.error = a.error.message;
      }
    });
    b.addCase(loadTask.pending, (s, a) => {
      s.detailRequests[a.meta.arg.taskId] = a.meta.requestId;
      s.detailLoading[a.meta.arg.taskId] = true;
      s.detailErrors[a.meta.arg.taskId] = undefined;
    });
    b.addCase(loadTask.fulfilled, (s, a) => {
      if (s.detailRequests[a.meta.arg.taskId] !== a.meta.requestId) return;
      saveDetail(s, a.payload);
      s.detailLoading[a.meta.arg.taskId] = false;
    });
    b.addCase(loadTask.rejected, (s, a) => {
      if (s.detailRequests[a.meta.arg.taskId] !== a.meta.requestId) return;
      s.detailLoading[a.meta.arg.taskId] = false;
      s.detailErrors[a.meta.arg.taskId] = a.error.message;
    });
    b.addCase(loadAssignmentMembers.fulfilled, (s, a) => {
      if (s.memberRequest === a.meta.requestId) s.members = a.payload;
    });
    b.addCase(loadAssignmentMembers.rejected, (s, a) => {
      if (s.memberRequest === a.meta.requestId) s.memberError = a.error.message;
    });
    b.addCase(loadAssignmentMembers.pending, (s, a) => {
      s.memberError = undefined;
      s.memberRequest = a.meta.requestId;
    });
    b.addCase(createTaskPackage.pending, (s, a) => {
      s.saving = true;
      s.mutationRequest = a.meta.requestId;
      s.error = undefined;
    });
    b.addCase(createTaskPackage.fulfilled, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      saveDetail(s, a.payload.current);
      s.saving = false;
      s.version++;
      s.notice = "Task package created";
    });
    b.addCase(createTaskPackage.rejected, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      s.saving = false;
      s.error = a.error.message;
    });
    b.addCase(saveTaskForm.pending, (s, a) => {
      s.saving = true;
      s.mutationRequest = a.meta.requestId;
      s.error = undefined;
    });
    b.addCase(saveTaskForm.fulfilled, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      saveDetail(s, a.payload.current);
      s.saving = false;
      s.version++;
      s.notice = "Task saved";
    });
    b.addCase(saveTaskForm.rejected, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      s.saving = false;
      s.error = a.error.message;
    });
    b.addCase(commandChecklist.pending, (s, a) => {
      s.saving = true;
      s.mutationRequest = a.meta.requestId;
      s.error = undefined;
      s.notice = undefined;
    });
    b.addCase(commandChecklist.fulfilled, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      const current = a.payload.current;
      const old = s.checklists[current.id];
      if (old)
        s.checklists[current.id] = { ...old, ...current, capabilities: [] };
      s.saving = false;
      s.version++;
      s.notice = checklistActionMessage(a.meta.arg.body.action);
    });
    b.addCase(commandChecklist.rejected, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      s.saving = false;
      s.error = a.error.message;
    });
    b.addMatcher(
      isAnyOf(
        moveTask.pending,
        deleteTask.pending,
        changeTaskReportee.pending,
        removeTaskReportee.pending,
        reopenTask.pending,
        saveReviewNote.pending,
      ),
      (s, a) => {
        s.mutationRequest = a.meta.requestId;
        s.saving = true;
        s.error = undefined;
        s.notice = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        moveTask.fulfilled,
        deleteTask.fulfilled,
        changeTaskReportee.fulfilled,
        removeTaskReportee.fulfilled,
        reopenTask.fulfilled,
        saveReviewNote.fulfilled,
      ),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.version++;
        s.notice = "Task work updated";
      },
    );
    b.addMatcher(
      isAnyOf(
        moveTask.rejected,
        deleteTask.rejected,
        changeTaskReportee.rejected,
        removeTaskReportee.rejected,
        reopenTask.rejected,
        saveReviewNote.rejected,
      ),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.error = a.error.message;
      },
    );
  },
});
export const { clearFeedback } = taskSlice.actions;
export default taskSlice.reducer;
