"use client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import type { LiveContext } from "../interfaces/live-context";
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
  const context = useRef<LiveContext>({});
  useEffect(() => {
    context.current = {
      workspaceId,
      projectId,
      taskId,
      requestId,
      view,
      runId,
    };
  }, [workspaceId, projectId, taskId, requestId, view, runId]);
  // The stream belongs to the signed-in user, not a route. Reconnecting on each
  // navigation would clear authorized views again and discard open form state.
  useEffect(() => {
    if (!profileId) return;
    const pending = dispatch(
      listenForLiveEvents({ readContext: () => context.current }),
    );
    return () => pending.abort();
  }, [dispatch, profileId]);
  return null;
}
