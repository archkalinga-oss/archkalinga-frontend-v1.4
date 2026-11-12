"use client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { listenForLiveEvents } from "../thunks/live-events-thunk";
export function LiveEvents() {
  const dispatch = useAppDispatch();
  const path = usePathname();
  const params = useSearchParams();
  const profileId = useAppSelector((s) => s.identity.profile?.id);
  const workspaceId = useAppSelector((s) => s.projects.workspaceId);
  const projectId = /^\/projects\/([^/]+)/.exec(path)?.[1];
  const taskId = /\/tasks\/([^/]+)/.exec(path)?.[1];
  const requestId = /\/change-requests\/([^/]+)/.exec(path)?.[1];
  const runId = params.get("runId") ?? undefined;
  const view = params.get("view") ?? undefined;
  useEffect(() => {
    if (profileId) {
      const pending = dispatch(
        listenForLiveEvents({
          workspaceId,
          projectId,
          taskId,
          requestId,
          view,
          runId,
        }),
      );
      return () => pending.abort();
    }
  }, [
    dispatch,
    profileId,
    workspaceId,
    projectId,
    taskId,
    requestId,
    view,
    runId,
  ]);
  return null;
}
