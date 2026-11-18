import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import type { AssignmentState } from "../interfaces/assignment-state";
import {
  assignmentScope,
  loadAssignmentOffer,
  loadAssignmentRequests,
  searchAssignmentCandidates,
  type AssignmentRequest,
} from "../thunks/assignment-thunks";

const initialState: AssignmentState = {
  generation: 0,
  decisions: {},
  offers: {},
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
      state,
      action: PayloadAction<{
        projectId: string;
        taskId: string;
        status: "ACCEPTED" | "DECLINED";
        revision: number;
      }>,
    ) {
      state.decisions[`${action.payload.projectId}:${action.payload.taskId}`] =
        action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadAssignmentOffer.pending, (state, action) => {
      state.offers[action.meta.arg.assignmentId] = {
        loading: true,
        requestId: action.meta.requestId,
      };
    });
    builder.addCase(loadAssignmentOffer.fulfilled, (state, action) => {
      const entry = state.offers[action.meta.arg.assignmentId];
      if (entry?.requestId === action.meta.requestId) {
        entry.loading = false;
        entry.data = action.payload;
      }
    });
    builder.addCase(loadAssignmentOffer.rejected, (state, action) => {
      const entry = state.offers[action.meta.arg.assignmentId];
      if (entry?.requestId === action.meta.requestId) {
        entry.loading = false;
        entry.error = action.meta.aborted ? undefined : action.error.message;
      }
    });
    builder.addCase(searchAssignmentCandidates.pending, (state, action) => {
      state.searchRequest = action.meta.requestId;
      state.searchKey = `${action.meta.arg.workspaceId}:${action.meta.arg.search.trim()}`;
      state.loading = true;
      state.error = undefined;
      if (!action.meta.arg.offset) {
        state.candidates = [];
        state.hasMore = false;
      }
    });
    builder.addCase(searchAssignmentCandidates.fulfilled, (state, action) => {
      if (state.searchRequest !== action.meta.requestId) return;
      state.candidates = action.meta.arg.offset
        ? [...state.candidates, ...action.payload]
        : action.payload;
      for (const person of action.payload)
        state.names[person.id] = person.displayName;
      state.loading = false;
      state.hasMore = action.payload.length === 30;
    });
    builder.addCase(searchAssignmentCandidates.rejected, (state, action) => {
      if (state.searchRequest !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addCase(loadAssignmentRequests.pending, (state, action) => {
      const key = assignmentScope(action.meta.arg);
      state.requests[key] = {
        items: state.requests[key]?.items ?? [],
        requestId: action.meta.requestId,
        loading: true,
      };
    });
    builder.addCase(loadAssignmentRequests.fulfilled, (state, action) => {
      const list = state.requests[assignmentScope(action.meta.arg)];
      if (list?.requestId !== action.meta.requestId) return;
      list.items = action.payload;
      if (!action.meta.arg.taskId)
        for (const offer of action.payload) {
          const key = `${action.meta.arg.projectId}:${offer.taskId}`;
          if (offer.revision > (state.decisions[key]?.revision ?? 0))
            delete state.decisions[key];
        }
      list.loading = false;
      for (const person of action.payload)
        state.names[person.userId] = person.displayName;
    });
    builder.addCase(loadAssignmentRequests.rejected, (state, action) => {
      const list = state.requests[assignmentScope(action.meta.arg)];
      if (list?.requestId !== action.meta.requestId) return;
      list.loading = false;
      list.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(
        clearUserData,
        clearAuthorizedViews,
        changeWorkspace,
        changeProject,
      ),
      (state) => ({ ...initialState, generation: state.generation + 1 }),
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
