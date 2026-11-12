"use client";
import { userMessage } from "@/shared/lib/user-message";

import { PageHeading } from "@/shared/components/page-heading";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { loadChangeRequest } from "../thunks/request-thunks";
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
  useEffect(() => {
    const pending = dispatch(loadChangeRequest({ projectId, requestId }));
    return () => pending.abort();
  }, [dispatch, projectId, requestId, state.version]);
  return (
    <>
      <Link
        href={`/projects/${projectId}/tasks`}
        className="mb-5 inline-block text-xs text-slate-500"
      >
        ← Back to project tasks
      </Link>
      <PageHeading
        title="Change request"
        description="Proposal, review, decisions and the conversation behind them."
      />
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that update. Please try again.",
          )}
        </p>
      )}
      <RequestDetailPanel projectId={projectId} />
    </>
  );
}
