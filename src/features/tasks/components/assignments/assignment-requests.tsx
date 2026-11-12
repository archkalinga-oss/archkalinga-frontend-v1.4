"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { clearAuthorizedViews } from "@/store/events";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useRef, useState } from "react";
import { useAssignmentRequests } from "../../hooks/assignments/use-assignment-members";
import {
  assignmentStatusLabel,
  recordAssignmentDecision,
} from "../../slices/assignment-slice";
import {
  decideAssignment,
  loadAssignmentRequests,
  type AssignmentDecision,
  type AssignmentRequest,
} from "../../thunks/assignment-thunks";
function RequestDecision({
  projectId,
  request,
}: {
  projectId: string;
  request: AssignmentRequest;
}) {
  const dispatch = useAppDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [done, setDone] = useState<"ACCEPTED" | "DECLINED">();
  const [command, setCommand] = useState<AssignmentDecision>();
  const sending = useRef(false);
  async function decide(decision: AssignmentDecision["decision"]) {
    if (sending.current) return;
    const body = command ?? {
      decision,
      expectedRevision: request.revision,
      idempotencyKey: crypto.randomUUID(),
    };
    setCommand(body);
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await dispatch(
        decideAssignment({
          projectId,
          taskId: request.taskId,
          body,
        }),
      ).unwrap();
      setDone(result.status);
      // Read capabilities again; a selected identity is never an optimistic grant.
      dispatch(clearAuthorizedViews());
      dispatch(recordAssignmentDecision({ projectId, ...result }));
    } catch (failure) {
      const code =
        typeof failure === "object" && failure && "code" in failure
          ? String(failure.code)
          : "";
      const ambiguous = !code || /^HTTP_5/.test(code);
      setUncertain(ambiguous);
      if (!ambiguous) setCommand(undefined);
      setError(
        ambiguous
          ? "The decision could not be confirmed. Retry the same decision before choosing another."
          : userMessage(
              failure instanceof Error
                ? failure
                : typeof failure === "object" && failure && "message" in failure
                  ? String(failure.message)
                  : "",
              "This request changed or is unavailable. Refresh requests before deciding again.",
            ),
      );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  if (done)
    return (
      <p role="status">
        {assignmentStatusLabel(done)}
        {done === "ACCEPTED" && (
          <>
            {" "}
            ·{" "}
            <Link href={`/projects/${projectId}/tasks/${request.taskId}`}>
              Open task
            </Link>
          </>
        )}
      </p>
    );
  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={busy || (uncertain && command?.decision !== "ACCEPT")}
          onClick={() => void decide("ACCEPT")}
        >
          {uncertain && command?.decision === "ACCEPT"
            ? "Retry acceptance"
            : "Accept task"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy || (uncertain && command?.decision !== "DECLINE")}
          onClick={() => void decide("DECLINE")}
        >
          {uncertain && command?.decision === "DECLINE"
            ? "Retry decline"
            : "Decline task"}
        </Button>
      </div>
      {error && (
        <div role="alert">
          {error}
          {!uncertain && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                void dispatch(loadAssignmentRequests({ projectId }))
              }
            >
              Refresh request
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
export function NotificationAssignment({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const list = useAssignmentRequests(projectId);
  const receipt = useAppSelector(
    (s) => s.assignments.decisions[`${projectId}:${taskId}`],
  );
  const request = list?.items.find(
    (item) => item.taskId === taskId && item.status === "PENDING",
  );
  if (receipt)
    return (
      <p role="status">
        {assignmentStatusLabel(receipt.status)}
        {receipt.status === "ACCEPTED" && (
          <>
            {" "}
            ·{" "}
            <Link href={`/projects/${projectId}/tasks/${taskId}`}>
              Open task
            </Link>
          </>
        )}
      </p>
    );
  if (!list || list.loading)
    return <p role="status">Loading assignment request…</p>;
  if (list.error)
    return (
      <div role="alert">
        {userMessage(list.error, "Assignment request could not load.")}{" "}
        <Button
          type="button"
          variant="ghost"
          onClick={() => void dispatch(loadAssignmentRequests({ projectId }))}
        >
          Retry assignment request
        </Button>
      </div>
    );
  if (!request) return <p>This request is no longer pending.</p>;
  return (
    <div className="mt-3 grid gap-2">
      <p>{request.title} · Pending acceptance</p>
      <p className="text-sm text-slate-600">
        Accepting responsibility is separate from joining the project.
      </p>
      <RequestDecision
        key={`${request.id}:${request.revision}`}
        projectId={projectId}
        request={request}
      />
    </div>
  );
}
export function TaskAssignmentStatus({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const requests = useAssignmentRequests(projectId, taskId);
  return (
    <section className="grid gap-2" aria-label="Assignment consent status">
      <h3 className="text-sm font-semibold">Assignment requests</h3>
      {(!requests || requests.loading) && (
        <p role="status">Loading acceptance status…</p>
      )}
      {requests?.error && <p role="alert">Assignment status is unavailable.</p>}
      {requests?.items.map((request) => (
        <p key={request.id}>
          {request.displayName} · {assignmentStatusLabel(request.status)}
        </p>
      ))}
    </section>
  );
}
