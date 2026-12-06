import { loadChangeRequest } from "@/features/change-requests/thunks/request-thunks";
import { loadTaskDocuments } from "@/features/documents/thunks/document-thunks";
import {
  loadProject,
  loadWorkspaceProjects,
  loadWorkspaces,
} from "@/features/projects/thunks/project-thunks";
import { loadSchedule } from "@/features/scheduling/thunks/schedule-thunks";
import {
  loadChecklistBoard,
  loadProjectTasks,
  loadTask,
} from "@/features/tasks/thunks/task-thunks";
import { createAppThunk } from "@/store/createAppThunk";
import {
  clearAuthorizedViews,
  clearUserData,
  liveStatusChanged,
  sessionExpired,
} from "@/store/events";
import { readLiveStream } from "../utils/live-stream";
import { loadNotifications, loadTaskComments } from "./collaboration-thunks";
import type { LiveContext } from "../interfaces/live-context";
export const listenForLiveEvents = createAppThunk(
  "collaboration/listenForLiveEvents",
  async (
    { readContext }: { readContext: () => LiveContext },
    { extra, dispatch, signal, abort },
  ) => {
    let ended = false,
      reconciling = false,
      again = false;
    function reconcile() {
      if (signal.aborted || ended) return;
      again = true;
      // Revoke stale access immediately, even while an earlier refresh is pending.
      dispatch(clearAuthorizedViews());
      if (reconciling) return;
      reconciling = true;
      void (async () => {
        try {
          while (again && !signal.aborted && !ended) {
            again = false;
            const context = readContext();
            const reads: PromiseLike<unknown>[] = [];
            reads.push(dispatch(loadNotifications(undefined)));
            reads.push(dispatch(loadWorkspaces()));
            if (context.workspaceId)
              reads.push(dispatch(loadWorkspaceProjects(context.workspaceId)));
            if (context.projectId) {
              reads.push(dispatch(loadProject(context.projectId)));
              reads.push(
                dispatch(loadProjectTasks({ projectId: context.projectId })),
              );
              if (context.view === "board")
                reads.push(
                  dispatch(
                    loadChecklistBoard({ projectId: context.projectId }),
                  ),
                );
              if (context.view === "gantt")
                reads.push(
                  dispatch(
                    loadSchedule({
                      projectId: context.projectId,
                      runId: context.runId,
                    }),
                  ),
                );
              if (context.taskId) {
                reads.push(
                  dispatch(
                    loadTask({
                      projectId: context.projectId,
                      taskId: context.taskId,
                    }),
                  ),
                );
                reads.push(
                  dispatch(
                    loadTaskDocuments({
                      projectId: context.projectId,
                      taskId: context.taskId,
                    }),
                  ),
                );
                reads.push(
                  dispatch(
                    loadTaskComments({
                      projectId: context.projectId,
                      taskId: context.taskId,
                    }),
                  ),
                );
              }
              if (context.requestId)
                reads.push(
                  dispatch(
                    loadChangeRequest({
                      projectId: context.projectId,
                      requestId: context.requestId,
                    }),
                  ),
                );
            }
            // Coalesce event bursts into one subsequent read of the latest route.
            await Promise.allSettled(reads);
          }
        } finally {
          reconciling = false;
        }
      })();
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
