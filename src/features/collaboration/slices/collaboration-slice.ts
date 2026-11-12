import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
  liveStatusChanged,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { CollaborationState } from "../interfaces/collaboration-state";
import {
  addTaskComment,
  editTaskComment,
  loadCommentAuthors,
  loadNotifications,
  loadProjectActivity,
  loadTaskComments,
  updateNotification,
} from "../thunks/collaboration-thunks";

const initialState: CollaborationState = {
  authors: {},
  notifications: { items: [], nextOffset: null, nextCursor: null },
  comments: [],
  activity: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "collaboration",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (state) => ({
        ...initialState,
        version: state.version + 1,
        liveStatus: state.liveStatus,
      }))
      .addCase(changeWorkspace, (state) => ({
        ...initialState,
        notifications: state.notifications,
        summary: state.summary,
        notificationLoaded: state.notificationLoaded,
        notificationRequest: state.notificationRequest,
        notificationLoading: state.notificationLoading,
        notificationError: state.notificationError,
        notificationMutations: state.notificationMutations,
      }))
      .addCase(changeProject, (state) => ({
        ...initialState,
        notifications: state.notifications,
        summary: state.summary,
        notificationLoaded: state.notificationLoaded,
        notificationRequest: state.notificationRequest,
        notificationLoading: state.notificationLoading,
        notificationError: state.notificationError,
        notificationMutations: state.notificationMutations,
      }));
    builder.addCase(liveStatusChanged, (state, action) => {
      state.liveStatus = action.payload;
    });
    builder.addCase(loadCommentAuthors.pending, (state, action) => {
      state.authorRequest = action.meta.requestId;
    });
    builder.addCase(loadCommentAuthors.fulfilled, (state, action) => {
      if (state.authorRequest === action.meta.requestId)
        state.authors = action.payload;
    });
    builder.addCase(loadNotifications.pending, (state, action) => {
      state.notificationRequest = action.meta.requestId;
      state.notificationLoading = true;
      state.notificationError = undefined;
    });
    builder.addCase(loadNotifications.fulfilled, (state, action) => {
      if (state.notificationRequest !== action.meta.requestId) return;
      state.summary = action.payload.summary;
      state.notifications = {
        ...action.payload,
        items: action.meta.arg
          ? [
              ...new Map(
                [...state.notifications.items, ...action.payload.items].map(
                  (item) => [item.id, item],
                ),
              ).values(),
            ]
          : action.payload.items,
      };
      state.notificationLoading = false;
      state.notificationLoaded = true;
    });
    builder.addCase(loadNotifications.rejected, (state, action) => {
      if (state.notificationRequest !== action.meta.requestId) return;
      state.notificationLoading = false;
      if (!action.meta.aborted) state.notificationError = action.error.message;
    });
    builder.addCase(updateNotification.pending, (state, action) => {
      state.notificationMutations ??= {};
      state.notificationMutations[action.meta.arg.id] = action.meta.requestId;
      state.notificationError = undefined;
    });
    builder.addCase(updateNotification.fulfilled, (state, action) => {
      if (
        state.notificationMutations?.[action.meta.arg.id] !==
        action.meta.requestId
      )
        return;
      delete state.notificationMutations[action.meta.arg.id];
      const item = state.notifications.items.find(
        (n) => n.id === action.meta.arg.id,
      );
      if (item) {
        if (!item.readAt && !item.dismissedAt && state.summary)
          state.summary.unreadCount = Math.max(
            0,
            state.summary.unreadCount - 1,
          );
        if (action.meta.arg.action === "READ")
          item.readAt = action.payload.updatedAt;
        else item.dismissedAt = action.payload.updatedAt;
      }
      // A read started before this write must not resurrect the old unread state.
      state.notificationRequest = undefined;
      state.notificationLoading = false;
    });
    builder.addCase(updateNotification.rejected, (state, action) => {
      if (
        state.notificationMutations?.[action.meta.arg.id] !==
        action.meta.requestId
      )
        return;
      delete state.notificationMutations[action.meta.arg.id];
      state.notificationError = action.error.message;
    });
    builder.addCase(loadTaskComments.pending, (state, action) => {
      state.commentRequest = action.meta.requestId;
      if (!action.meta.arg.offset) state.comments = [];
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadTaskComments.fulfilled, (state, action) => {
      if (state.commentRequest !== action.meta.requestId) return;
      state.comments = action.meta.arg.offset
        ? [...state.comments, ...action.payload]
        : action.payload;
      state.loading = false;
    });
    builder.addCase(loadTaskComments.rejected, (state, action) => {
      if (state.commentRequest !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addCase(loadProjectActivity.pending, (state, action) => {
      state.activityRequest = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadProjectActivity.fulfilled, (state, action) => {
      if (state.activityRequest !== action.meta.requestId) return;
      state.activity = action.meta.arg.offset
        ? [...state.activity, ...action.payload]
        : action.payload;
      state.loading = false;
    });
    builder.addCase(loadProjectActivity.rejected, (state, action) => {
      if (state.activityRequest !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(addTaskComment.pending, editTaskComment.pending),
      (state, action) => {
        state.saving = true;
        state.mutationRequest = action.meta.requestId;
        state.error = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(addTaskComment.fulfilled, editTaskComment.fulfilled),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.version++;
      },
    );
    builder.addMatcher(
      isAnyOf(addTaskComment.rejected, editTaskComment.rejected),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.error = action.error.message;
      },
    );
  },
});
export default slice.reducer;
