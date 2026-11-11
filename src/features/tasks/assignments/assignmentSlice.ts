import { createSlice, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import {
  clearUserData,
  clearAuthorizedViews,
  changeWorkspace,
  changeProject,
} from "@/store/events";
import {
  assignmentScope,
  loadAssignmentRequests,
  searchAssignmentCandidates,
  type AssignmentRequest,
} from "./assignmentThunks";
import type { components } from "@/shared/api/schema";
type State = {
  names: Record<string, string>;
  decisions: Record<
    string,
    { status: "ACCEPTED" | "DECLINED"; revision: number }
  >;
  candidates: components["schemas"]["ProfileController_discovery"];
  searchRequest?: string;
  searchKey?: string;
  loading: boolean;
  error?: string;
  hasMore: boolean;
  requests: Record<
    string,
    {
      items: AssignmentRequest[];
      requestId?: string;
      loading: boolean;
      error?: string;
    }
  >;
};
const initialState: State = {
  decisions: {},
  names: {},
  candidates: [],
  loading: false,
  hasMore: false,
  requests: {},
};
const slice = createSlice({
  name: "assignments",
  initialState,
  reducers: {
    recordAssignmentDecision(
      s,
      a: PayloadAction<{
        projectId: string;
        taskId: string;
        status: "ACCEPTED" | "DECLINED";
        revision: number;
      }>,
    ) {
      s.decisions[`${a.payload.projectId}:${a.payload.taskId}`] = a.payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(searchAssignmentCandidates.pending, (s, a) => {
      s.searchRequest = a.meta.requestId;
      s.searchKey = `${a.meta.arg.workspaceId}:${a.meta.arg.search.trim()}`;
      s.loading = true;
      s.error = undefined;
      if (!a.meta.arg.offset) {
        s.candidates = [];
        s.hasMore = false;
      }
    });
    b.addCase(searchAssignmentCandidates.fulfilled, (s, a) => {
      if (s.searchRequest !== a.meta.requestId) return;
      s.candidates = a.meta.arg.offset
        ? [...s.candidates, ...a.payload]
        : a.payload;
      for (const person of a.payload) s.names[person.id] = person.displayName;
      s.loading = false;
      s.hasMore = a.payload.length === 30;
    });
    b.addCase(searchAssignmentCandidates.rejected, (s, a) => {
      if (s.searchRequest !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addCase(loadAssignmentRequests.pending, (s, a) => {
      const key = assignmentScope(a.meta.arg);
      s.requests[key] = {
        items: s.requests[key]?.items ?? [],
        requestId: a.meta.requestId,
        loading: true,
      };
    });
    b.addCase(loadAssignmentRequests.fulfilled, (s, a) => {
      const list = s.requests[assignmentScope(a.meta.arg)];
      if (list?.requestId !== a.meta.requestId) return;
      list.items = a.payload;
      if (!a.meta.arg.taskId)
        for (const offer of a.payload) {
          const key = `${a.meta.arg.projectId}:${offer.taskId}`;
          if (offer.revision > (s.decisions[key]?.revision ?? 0))
            delete s.decisions[key];
        }
      list.loading = false;
      for (const person of a.payload)
        s.names[person.userId] = person.displayName;
    });
    b.addCase(loadAssignmentRequests.rejected, (s, a) => {
      const list = s.requests[assignmentScope(a.meta.arg)];
      if (list?.requestId !== a.meta.requestId) return;
      list.loading = false;
      list.error = a.error.message;
    });
    b.addMatcher(
      isAnyOf(
        clearUserData,
        clearAuthorizedViews,
        changeWorkspace,
        changeProject,
      ),
      () => initialState,
    );
  },
});
export const { recordAssignmentDecision } = slice.actions;
export default slice.reducer;
export const assignmentStatusLabel = (status: AssignmentRequest["status"]) =>
  ({
    PENDING: "Pending acceptance",
    ACCEPTED: "Accepted",
    DECLINED: "Declined",
    CANCELLED: "Cancelled",
  })[status];
