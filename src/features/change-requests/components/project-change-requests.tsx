"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { loadChangeRequests } from "../thunks/request-thunks";
export function ProjectChangeRequests({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.requests);
  useEffect(() => {
    const request = dispatch(loadChangeRequests({ projectId }));
    return () => request.abort();
  }, [dispatch, projectId, state.version]);
  return (
    <section className="grid gap-5">
      <h1>Change requests</h1>
      <p>
        Review proposed changes separately from task metadata and execution.
        Open a task to propose a change.
      </p>
      {state.error && <p role="alert">{userMessage(state.error)}</p>}
      {state.loading && <p role="status">Loading change requests…</p>}
      <ul className="grid gap-3">
        {state.list.items.map((request) => (
          <li key={request.id} className="rounded border p-3">
            <Link href={`/projects/${projectId}/change-requests/${request.id}`}>
              {request.title}
            </Link>
            <span className="ml-3 text-sm">{request.status}</span>
            <Link
              className="ml-3 text-sm"
              href={`/projects/${projectId}/tasks/${request.taskId}`}
            >
              Open task →
            </Link>
          </li>
        ))}
      </ul>
      {!state.loading && !state.error && !state.list.items.length && (
        <p>No change requests in this view.</p>
      )}
      {state.list.hasMore && (
        <Button
          disabled={state.loading}
          onClick={() =>
            void dispatch(
              loadChangeRequests({
                projectId,
                offset: state.list.items.length,
              }),
            )
          }
        >
          Load more change requests
        </Button>
      )}
    </section>
  );
}
