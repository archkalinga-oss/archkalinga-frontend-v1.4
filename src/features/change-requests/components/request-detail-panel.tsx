"use client";
import { RichContent } from "@/shared/components/rich-content";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadRequestImpactMap } from "../thunks/request-thunks";
import { requestStatusLabels } from "../enums/change-request";
import { useRequestDraftSession } from "../hooks/use-request-draft-session";
import { RequestActions } from "./request-actions";
import { RequestHistory } from "./request-history";
import { RequestMessages } from "./request-messages";
import { TaskFormDialog } from "@/features/tasks/components/task-form/task-form-dialog";
const Graph = dynamic(
  () =>
    import("@/features/tasks/components/dependency-graph-canvas").then(
      (m) => m.DependencyGraphCanvas,
    ),
  { ssr: false, loading: () => <p>Loading impact graph…</p> },
);
export function RequestDetailPanel({
  projectId,
  fullPage = false,
}: {
  projectId: string;
  fullPage?: boolean;
}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const state = useAppSelector((s) => s.requests);
  const user = useAppSelector((s) => s.identity.profile);
  const members = useAppSelector((s) => s.projects.members);
  const tasks = useAppSelector((s) => s.tasks.entities);
  const detail = state.detail;
  const { tab, setTab } = useRequestDraftSession();
  const [creating, setCreating] = useState<boolean | undefined>();
  const requestId = detail?.id;
  useEffect(() => {
    if (tab === "Impact map" && requestId) {
      const pending = dispatch(loadRequestImpactMap({ projectId, requestId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, requestId, tab, state.version]);
  if (!detail) return <p role="status">Loading change request…</p>;
  const person = (id: string) =>
    id === user?.id
      ? `${user.displayName} (you)`
      : (members.find((m) => m.membership.userId === id)?.displayName ??
        "Participant unavailable");
  const canLink =
    detail.currentResponsibleUserId === user?.id &&
    ["OPEN", "ESCALATED", "AWAITING_WORK"].includes(detail.status);
  return (
    <section className="mt-4 grid gap-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="m-0 text-xl font-semibold">{detail.title}</h2>
          <p className="mt-2 text-sm text-slate-500">
            {requestStatusLabels[detail.status]}
          </p>
        </div>
        {!fullPage && (
          <Link href={`/projects/${projectId}/change-requests/${detail.id}`}>
            Open full page
          </Link>
        )}
      </div>
      <nav
        aria-label="Related task"
        className="flex flex-wrap gap-4 text-sm text-emerald-800 underline"
      >
        <Link
          href={`/projects/${projectId}/tasks/${detail.taskId}?section=change-requests`}
        >
          {tasks[detail.taskId]?.title ?? "Open originating task"}
        </Link>
        <Link href={`/projects/${projectId}/change-requests`}>
          All change requests
        </Link>
      </nav>
      <dl className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Original requester</dt>
          <dd>{person(detail.createdByUserId)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Current responsibility</dt>
          <dd>{person(detail.currentResponsibleUserId)}</dd>
        </div>
      </dl>
      <nav className="flex flex-wrap gap-2" aria-label="Request sections">
        {["Overview", "Conversation", "History", "Impact map"].map((label) => (
          <Button
            key={label}
            variant={label === tab ? "primary" : "ghost"}
            aria-pressed={label === tab}
            onClick={() => setTab(label)}
          >
            {label}
          </Button>
        ))}
      </nav>
      {tab === "Conversation" ? (
        <RequestMessages projectId={projectId} requestId={detail.id} />
      ) : tab === "History" ? (
        <RequestHistory projectId={projectId} requestId={detail.id} />
      ) : tab === "Impact map" ? (
        state.impactMap ? (
          <Graph
            nodes={state.impactMap.nodes.map((node) => ({
              id: node.id,
              title: node.title ?? "Unavailable item",
              ...(node.kind === "TASK" ? { taskId: node.id } : {}),
            }))}
            edges={state.impactMap.edges.map((edge, index) => ({
              id: String(index),
              source: edge.from,
              target: edge.to,
              label: edge.relationship,
            }))}
            onOpenTask={(id) =>
              router.push(`/projects/${projectId}/tasks/${id}`)
            }
          />
        ) : (
          <p role="status">Loading impact relationships…</p>
        )
      ) : (
        <>
          <section>
            <h3>Reason for change</h3>
            <p>{detail.reason}</p>
            <h3>Proposed changes</h3>
            <RichContent value={detail.proposedChanges} />
          </section>
          <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <span>Impact: {detail.impactType}</span>
            <span>Priority: {detail.priority}</span>
            <span>Cost impact: {detail.costImpact ?? "Not specified"}</span>
            <span>
              Time impact:{" "}
              {detail.timeImpactDays == null
                ? "Not specified"
                : `${detail.timeImpactDays} days`}
            </span>
          </div>
          <section aria-label="Reportee route">
            <h3>Reportee route</h3>
            <ol className="grid gap-2">
              {detail.route.map((level, index) => (
                <li
                  key={`${index}:${level.userId}`}
                  className="rounded-lg border border-slate-200 p-3 text-sm"
                  aria-current={
                    detail.currentLevel === index ? "step" : undefined
                  }
                >
                  <strong>
                    Level {index + 1}: {person(level.userId)}
                  </strong>
                  <p className="mb-0 text-xs text-slate-500">
                    {tasks[level.taskId]?.title ?? "Recorded task"}
                    {detail.currentLevel === index
                      ? " · Current responsibility"
                      : ""}
                  </p>
                </li>
              ))}
            </ol>
            {detail.currentLevel === -1 && (
              <p className="text-sm">
                {detail.status === "RESOLUTION_PROPOSED"
                  ? "The solution has returned to the original requester for confirmation."
                  : "The request is no longer with a reportee."}
              </p>
            )}
            <p className="text-xs text-slate-500">
              Recorded participants are retained when responsibility changes.
              Earlier explanations remain in Conversation and project activity.
            </p>
          </section>
          {detail.resolution && (
            <section className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-4">
              <h3>Latest explanation</h3>
              <p>{detail.resolution}</p>
              <p className="text-xs text-slate-500">
                By{" "}
                {detail.resolvedByUserId
                  ? person(detail.resolvedByUserId)
                  : "Participant unavailable"}
              </p>
            </section>
          )}
          {detail.closureReason && (
            <section>
              <h3>Closed without resolution</h3>
              <p>{detail.closureReason}</p>
            </section>
          )}
          <section aria-label="Linked work" className="grid gap-3">
            <h3>Linked work</h3>
            {detail.workRequired && (
              <p className="text-sm">
                Required work must be accepted as complete before the solution
                can continue. Reopening or deleting required work keeps it
                blocking.
              </p>
            )}
            {detail.workRequired &&
              !detail.linkedTasks.some((t) => t.requiredForResolution) && (
                <p role="status">
                  No required task has been linked yet. Add required work before
                  proposing a solution.
                </p>
              )}
            {detail.linkedTasks.map((task) => (
              <div
                key={task.taskId}
                className="flex flex-wrap justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm"
              >
                <Link
                  className="text-emerald-800 underline"
                  href={`/projects/${projectId}/tasks/${task.taskId}`}
                >
                  {tasks[task.taskId]?.title ?? "Open linked task"}
                </Link>
                <span>
                  {task.requiredForResolution ? "Required" : "Context only"} ·{" "}
                  {task.completed ? "Completed" : "Not complete"}
                </span>
              </div>
            ))}
            {!detail.linkedTasks.length && !detail.workRequired && (
              <p className="text-sm text-slate-500">No related work.</p>
            )}
            {canLink && (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setCreating(true)}>
                  Create required task
                </Button>
                <Button variant="ghost" onClick={() => setCreating(false)}>
                  Create contextual task
                </Button>
              </div>
            )}
            <p className="text-xs text-slate-500">
              A request link does not grant access to a task. Normal task
              permissions apply.
            </p>
          </section>
          <RequestActions
            key={`${projectId}:${detail.id}`}
            projectId={projectId}
            request={detail}
          />
        </>
      )}
      {creating !== undefined && (
        <TaskFormDialog
          projectId={projectId}
          requestLink={{
            relatedChangeRequestId: detail.id,
            requiredForResolution: creating,
          }}
          onClose={() => setCreating(undefined)}
        />
      )}
    </section>
  );
}
