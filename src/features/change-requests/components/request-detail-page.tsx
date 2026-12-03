"use client";
import { userMessage } from "@/shared/lib/user-message";

import { Button } from "@/shared/ui/button";
import { PageHeading } from "@/shared/components/page-heading";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { loadChangeRequest } from "../thunks/request-thunks";
import { loadProjectMembers } from "@/features/projects/thunks/project-thunks";
import { RequestDraftSession } from "../hooks/use-request-draft-session";
import { RequestDetailPanel } from "./request-detail-panel";
export function RequestDetailPage({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.requests);
  const userId = useAppSelector((s) => s.identity.profile?.id);
  useEffect(() => {
    const pending = dispatch(loadProjectMembers(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, state.version]);
  const taskVersion = useAppSelector((s) => s.tasks.version);
  useEffect(() => {
    const pending = dispatch(loadChangeRequest({ projectId, requestId }));
    return () => pending.abort();
  }, [dispatch, projectId, requestId, state.version, taskVersion]);
  return (
    <RequestDraftSession key={`${userId}:${projectId}:${requestId}`}>
      <Link
        href={
          state.detail?.id === requestId
            ? `/projects/${projectId}/tasks/${state.detail.taskId}?section=change-requests`
            : `/projects/${projectId}/tasks`
        }
        className="mb-5 inline-block text-xs text-slate-500"
      >
        ← Back to task change requests
      </Link>
      <PageHeading
        title="Change request"
        description="Responsibility, solutions, required work and conversation."
      >
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(loadChangeRequest({ projectId, requestId }))
          }
        >
          Refresh request
        </Button>
      </PageHeading>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that update. Please try again.",
          )}{" "}
          <Button
            variant="ghost"
            onClick={() =>
              void dispatch(loadChangeRequest({ projectId, requestId }))
            }
          >
            Retry request
          </Button>
        </p>
      )}
      {state.detail?.id === requestId ? (
        <RequestDetailPanel key={requestId} projectId={projectId} fullPage />
      ) : (
        !state.error && <p role="status">Loading change request…</p>
      )}
    </RequestDraftSession>
  );
}
