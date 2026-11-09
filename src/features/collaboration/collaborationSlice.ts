import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import {
  clearUserData,
  changeProject,
  changeWorkspace,
  liveStatusChanged,
} from "@/store/events";
import {
  loadNotifications,
  loadCommentAuthors,
  updateNotification,
  loadTaskComments,
  editTaskComment,
  addTaskComment,
  loadProjectActivity,
} from "./collaborationThunks";
type State = {
  authors: Record<string, string>;
  authorRequest?: string;
  liveStatus?: string;
  summary?: components["schemas"]["NotificationsController_summary"];
  notifications: components["schemas"]["NotificationsController_list"];
  comments: components["schemas"]["CollaborationController_comments"];
  activity: components["schemas"]["CollaborationController_activity"];
  notificationRequest?: string;
  notificationLoading?: boolean;
  notificationLoaded?: boolean;
  notificationError?: string;
  notificationMutations?: Record<string, string>;
  commentRequest?: string;
  activityRequest?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
const initialState: State = {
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
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialState,
        version: s.version + 1,
        liveStatus: s.liveStatus,
      }))
      .addCase(changeWorkspace, (s) => ({
        ...initialState,
        notifications: s.notifications,
        summary: s.summary,
        notificationLoaded: s.notificationLoaded,
        notificationRequest: s.notificationRequest,
        notificationLoading: s.notificationLoading,
        notificationError: s.notificationError,
        notificationMutations: s.notificationMutations,
      }))
      .addCase(changeProject, (s) => ({
        ...initialState,
        notifications: s.notifications,
        summary: s.summary,
        notificationLoaded: s.notificationLoaded,
        notificationRequest: s.notificationRequest,
        notificationLoading: s.notificationLoading,
        notificationError: s.notificationError,
        notificationMutations: s.notificationMutations,
      }));
    b.addCase(liveStatusChanged, (s, a) => {
      s.liveStatus = a.payload;
    });
    b.addCase(loadCommentAuthors.pending, (s, a) => {
      s.authorRequest = a.meta.requestId;
    });
    b.addCase(loadCommentAuthors.fulfilled, (s, a) => {
      if (s.authorRequest === a.meta.requestId) s.authors = a.payload;
    });
    b.addCase(loadNotifications.pending, (s, a) => {
      s.notificationRequest = a.meta.requestId;
      s.notificationLoading = true;
      s.notificationError = undefined;
    });
    b.addCase(loadNotifications.fulfilled, (s, a) => {
      if (s.notificationRequest !== a.meta.requestId) return;
      s.summary = a.payload.summary;
      s.notifications = {
        ...a.payload,
        items: a.meta.arg
          ? [
              ...new Map(
                [...s.notifications.items, ...a.payload.items].map((item) => [
                  item.id,
                  item,
                ]),
              ).values(),
            ]
          : a.payload.items,
      };
      s.notificationLoading = false;
      s.notificationLoaded = true;
    });
    b.addCase(loadNotifications.rejected, (s, a) => {
      if (s.notificationRequest !== a.meta.requestId) return;
      s.notificationLoading = false;
      if (!a.meta.aborted) s.notificationError = a.error.message;
    });
    b.addCase(updateNotification.pending, (s, a) => {
      s.notificationMutations ??= {};
      s.notificationMutations[a.meta.arg.id] = a.meta.requestId;
      s.notificationError = undefined;
    });
    b.addCase(updateNotification.fulfilled, (s, a) => {
      if (s.notificationMutations?.[a.meta.arg.id] !== a.meta.requestId) return;
      delete s.notificationMutations[a.meta.arg.id];
      const item = s.notifications.items.find((n) => n.id === a.meta.arg.id);
      if (item) {
        if (!item.readAt && !item.dismissedAt && s.summary)
          s.summary.unreadCount = Math.max(0, s.summary.unreadCount - 1);
        if (a.meta.arg.action === "READ") item.readAt = a.payload.updatedAt;
        else item.dismissedAt = a.payload.updatedAt;
      }
      // A read started before this write must not resurrect the old unread state.
      s.notificationRequest = undefined;
      s.notificationLoading = false;
    });
    b.addCase(updateNotification.rejected, (s, a) => {
      if (s.notificationMutations?.[a.meta.arg.id] !== a.meta.requestId) return;
      delete s.notificationMutations[a.meta.arg.id];
      s.notificationError = a.error.message;
    });
    b.addCase(loadTaskComments.pending, (s, a) => {
      s.commentRequest = a.meta.requestId;
      if (!a.meta.arg.offset) s.comments = [];
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadTaskComments.fulfilled, (s, a) => {
      if (s.commentRequest !== a.meta.requestId) return;
      s.comments = a.meta.arg.offset
        ? [...s.comments, ...a.payload]
        : a.payload;
      s.loading = false;
    });
    b.addCase(loadTaskComments.rejected, (s, a) => {
      if (s.commentRequest !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addCase(loadProjectActivity.pending, (s, a) => {
      s.activityRequest = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadProjectActivity.fulfilled, (s, a) => {
      if (s.activityRequest !== a.meta.requestId) return;
      s.activity = a.meta.arg.offset
        ? [...s.activity, ...a.payload]
        : a.payload;
      s.loading = false;
    });
    b.addCase(loadProjectActivity.rejected, (s, a) => {
      if (s.activityRequest !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addMatcher(
      isAnyOf(addTaskComment.pending, editTaskComment.pending),
      (s, a) => {
        s.saving = true;
        s.mutationRequest = a.meta.requestId;
        s.error = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(addTaskComment.fulfilled, editTaskComment.fulfilled),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.version++;
      },
    );
    b.addMatcher(
      isAnyOf(addTaskComment.rejected, editTaskComment.rejected),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.error = a.error.message;
      },
    );
  },
});
export default slice.reducer;
