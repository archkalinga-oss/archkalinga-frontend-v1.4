"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TaskSelect } from "@/features/tasks/components/dependencies/dependency-fields";
import { useChangeRequestForm } from "../hooks/use-change-request-form";
import { ChangeRequestForm } from "./change-request-form";
import { loadChangeRequests } from "../thunks/request-thunks";
export function ProjectChangeRequests({ projectId }: { projectId: string }) {
  const [taskId, setTaskId] = useState("");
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
        Follow proposals from discussion to decision. Choose the affected task
        to propose a change; request corrections to submitted work from its
        checklist instead.
      </p>
      <section
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:max-w-xl"
        aria-label="Propose a task change"
      >
        <TaskSelect
          projectId={projectId}
          value={taskId}
          onChange={setTaskId}
          label="Task to change"
        />
        {taskId && (
          <TaskProposal key={taskId} projectId={projectId} taskId={taskId} />
        )}
      </section>
      {state.error && (
        <p role="alert">
          {userMessage(state.error)}{" "}
          <Button
            variant="ghost"
            onClick={() => void dispatch(loadChangeRequests({ projectId }))}
          >
            Retry
          </Button>
        </p>
      )}
      {state.loading && <p role="status">Loading change requests…</p>}
      <ul className="grid gap-3">
        {state.list.items.map((request) => (
          <li key={request.id} className="rounded border p-3">
            <Link href={`/projects/${projectId}/change-requests/${request.id}`}>
              {request.title}
            </Link>
            <span className="ml-3 text-sm">
              {request.status.charAt(0) +
                request.status.slice(1).toLowerCase().replaceAll("_", " ")}
            </span>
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
        <p>No change requests yet. Choose a task above to start a proposal.</p>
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

function TaskProposal({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const draft = useChangeRequestForm(projectId, taskId);
  return (
    <div className="grid gap-3">
      <Button onClick={draft.toggleForm}>
        {draft.isFormOpen ? "Close proposal draft" : "Propose a change"}
      </Button>
      {draft.isFormOpen && <ChangeRequestForm draft={draft} />}
      {draft.inputError && <p role="alert">{draft.inputError}</p>}
    </div>
  );
}
