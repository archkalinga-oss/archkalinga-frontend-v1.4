"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import { useChangeRequestForm } from "../hooks/use-change-request-form";
import {
  loadChangeRequest,
  loadChangeRequests,
} from "../thunks/request-thunks";
import { ChangeRequestForm } from "./change-request-form";
import { RequestDetailPanel } from "./request-detail-panel";
export function TaskChangeRequests(props: {
  projectId: string;
  taskId: string;
}) {
  return (
    <TaskChangeRequestsSession
      key={`${props.projectId}:${props.taskId}`}
      {...props}
    />
  );
}
function TaskChangeRequestsSession({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.requests);
  const draft = useChangeRequestForm(projectId, taskId);
  const { inputError, isFormOpen, toggleForm } = draft;
  useEffect(() => {
    const request = dispatch(loadChangeRequests({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, state.version]);
  const [requestId, setRequestId] = useState<string>();
  useEffect(() => {
    if (requestId) {
      const pending = dispatch(loadChangeRequest({ projectId, requestId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, requestId, state.version]);
  const detail = state.detail;
  return (
    <>
      <div className="toolbar flex justify-end items-center [gap:16px] [margin-bottom:20px] flex-wrap [&_input]:[width:250px] [@media(max-width:760px)]:[&_input]:w-full">
        <Button type="button" variant="secondary" onClick={() => toggleForm()}>
          New request
        </Button>
      </div>
      {state.error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that update. Please try again.",
          )}
        </p>
      )}
      {inputError && (
        <p role="alert" className="text-sm text-red-700">
          {inputError}
        </p>
      )}
      {isFormOpen && <ChangeRequestForm draft={draft} />}
      {state.loading && <p>Loading requests…</p>}
      {state.list.items.map((request) => (
        <article
          className="definition-row [border-bottom:1px_solid_#edf0f4] [padding:18px_0] [&:last-child]:border-0 [&_h3]:[margin:0_0_12px]"
          key={request.id}
        >
          <div className="checklist-heading flex justify-between [gap:15px]">
            <h3>{request.title}</h3>
            <span className="badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf]">
              {request.status}
            </span>
          </div>
          <p className="muted [color:var(--muted)]">{request.reason}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setRequestId(request.id)}
          >
            Open request
          </Button>
        </article>
      ))}
      {!state.list.items.length && !state.loading && (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>No change requests</h2>
          <p>Keep proposals and decisions connected to this task.</p>
        </div>
      )}
      {state.list.hasMore && (
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadChangeRequests({
                projectId,
                taskId,
                offset: state.list.items.length,
              }),
            )
          }
        >
          Load more requests
        </Button>
      )}
      {requestId && detail && <RequestDetailPanel projectId={projectId} />}
    </>
  );
}
