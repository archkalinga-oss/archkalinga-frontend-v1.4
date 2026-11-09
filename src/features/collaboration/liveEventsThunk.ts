import { createAppThunk } from "@/store/createAppThunk";
import {
  clearAuthorizedViews,
  clearUserData,
  sessionExpired,
  liveStatusChanged,
} from "@/store/events";
import { readLiveStream } from "./liveStream";
import { loadNotifications, loadTaskComments } from "./collaborationThunks";
import {
  loadWorkspaces,
  loadWorkspaceProjects,
  loadProject,
} from "@/features/projects/projectThunks";
import {
  loadTask,
  loadProjectTasks,
  loadChecklistBoard,
} from "@/features/tasks/taskThunks";
import { loadSchedule } from "@/features/scheduling/scheduleThunks";
import { loadTaskDocuments } from "@/features/documents/documentThunks";
import { loadChangeRequest } from "@/features/change-requests/requestThunks";
type Context = {
  workspaceId?: string;
  projectId?: string;
  taskId?: string;
  requestId?: string;
  view?: string;
  runId?: string;
};
export const listenForLiveEvents = createAppThunk(
  "collaboration/listenForLiveEvents",
  async (context: Context, { extra, dispatch, signal, abort }) => {
    let ended = false,
      reconciling = false,
      again = false;
    function reconcile() {
      if (signal.aborted || ended) return;
      again = true;
      if (reconciling) return;
      reconciling = true;
      try {
        while (again && !signal.aborted) {
          again = false;
          dispatch(clearAuthorizedViews());
          void dispatch(loadNotifications(undefined));
          void dispatch(loadWorkspaces());
          if (context.workspaceId)
            void dispatch(loadWorkspaceProjects(context.workspaceId));
          if (context.projectId) {
            void dispatch(loadProject(context.projectId));
            void dispatch(loadProjectTasks({ projectId: context.projectId }));
            if (context.view === "board")
              void dispatch(
                loadChecklistBoard({ projectId: context.projectId }),
              );
            if (context.view === "gantt")
              void dispatch(
                loadSchedule({
                  projectId: context.projectId,
                  runId: context.runId,
                }),
              );
            if (context.taskId) {
              void dispatch(
                loadTask({
                  projectId: context.projectId,
                  taskId: context.taskId,
                }),
              );
              void dispatch(
                loadTaskDocuments({
                  projectId: context.projectId,
                  taskId: context.taskId,
                }),
              );
              void dispatch(
                loadTaskComments({
                  projectId: context.projectId,
                  taskId: context.taskId,
                }),
              );
            }
            if (context.requestId)
              void dispatch(
                loadChangeRequest({
                  projectId: context.projectId,
                  requestId: context.requestId,
                }),
              );
          }
        }
      } finally {
        reconciling = false;
      }
    }
    while (!signal.aborted && !ended) {
      dispatch(liveStatusChanged("connecting"));
      try {
        const result = await extra.client.GET("/notifications/events", {
          parseAs: "stream",
          signal,
        });
        if (signal.aborted) return;
        if (result.response.status === 401) {
          ended = true;
          extra.clear();
          dispatch(clearUserData());
          dispatch(sessionExpired());
          return;
        }
        if (!result.response.ok || !result.data)
          throw new Error("Live updates unavailable");
        dispatch(liveStatusChanged("live"));
        // The server sends an initial reconciliation frame on every connection.
        // Let that frame drive the refresh so reads are not duplicated here.
        await readLiveStream(result.data, (kind) => {
          if (signal.aborted) return;
          if (kind === "SESSION_ENDED") {
            ended = true;
            extra.clear();
            dispatch(clearUserData());
            dispatch(sessionExpired());
            abort();
          } else reconcile();
        });
      } catch {
        if (signal.aborted || ended) return;
        dispatch(liveStatusChanged("reconnecting"));
      }
      if (!ended && !signal.aborted)
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 3000);
          signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
        });
    }
  },
);
