"use client";
import { decodeDisplayText, formatLabel } from "@/shared/lib/normalize-text";
import { isBranchedSource } from "../utils/branched-source";
import { checklistBranchDisabledReason } from "../utils/checklist-branching";
import { checklistDetailTabs } from "@/features/tasks/constants/detail-tabs";
import { useDetailTab } from "@/features/tasks/hooks/task-detail/use-detail-tab";
import { successMessage, userMessage } from "@/shared/lib/user-message";
import { useTaskDetailSummary } from "../hooks/task-detail/use-task-detail-summary";

import { TaskDocuments } from "@/features/documents/components/task-documents";
import { RichContent } from "@/shared/components/rich-content";
import { richEditorValue } from "@/shared/components/rich-value";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ArrowUpRight, GitBranch, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { loadChecklistHistory } from "../thunks/task-management-thunks";
import { loadTask } from "../thunks/task-thunks";
import { type ChecklistActionDraft } from "./checklist-actions";
import { ChecklistHistory } from "./checklist-history";
import { TaskCreateDialog } from "./task-create-dialog";
import { ChecklistWorkflowPanel } from "./task-detail/checklist-workflow-panel";
import { ScheduleProperties } from "./task-detail/detail-properties";
import {
  DetailTabs,
  StageBadge,
  TaskBreadcrumbs,
} from "./task-detail/detail-ui";
import { TaskFormDialog } from "./task-form/task-form-dialog";
import { TaskPeople } from "./task-people";
export function ChecklistDetailPage({
  projectId,
  taskId,
  itemId,
}: {
  projectId: string;
  taskId: string;
  itemId: string;
}) {
  const dispatch = useAppDispatch();
  const returnTo = useSearchParams().get("returnTo");
  const safeReturn =
    returnTo?.startsWith(`/projects/${projectId}/tasks?`) ||
    returnTo === `/projects/${projectId}/tasks`
      ? returnTo
      : `/projects/${projectId}/tasks`;
  const state = useAppSelector((s) => s.tasks);
  const item = state.checklists[itemId];
  const task = state.entities[taskId];
  const [tab, setTab] = useDetailTab(checklistDetailTabs);
  const [workflowDraft, setWorkflowDraft] =
    useState<Partial<ChecklistActionDraft>>();
  const [editing, setEditing] = useState(false);
  const [branching, setBranching] = useState(false);
  const summary = useTaskDetailSummary(projectId, taskId, itemId);
  useEffect(() => {
    const pending = dispatch(loadTask({ projectId, taskId }));
    return () => pending.abort();
  }, [dispatch, projectId, taskId, state.version]);
  useEffect(() => {
    const pending = dispatch(loadChecklistHistory({ projectId, itemId }));
    return () => pending.abort();
  }, [dispatch, projectId, itemId, state.version]);
  if (!item || item.taskId !== taskId)
    return (
      <>
        <Link
          className="text-sm text-emerald-800"
          href={`/projects/${projectId}/tasks/${taskId}`}
        >
          Back to task
        </Link>
        <p
          className="mt-5 text-sm text-slate-600"
          role={state.detailErrors[taskId] ? "alert" : "status"}
        >
          {state.detailErrors[taskId]
            ? userMessage(
                state.detailErrors[taskId],
                "This checklist could not load.",
              )
            : state.detailLoading[taskId]
              ? "Loading checklist…"
              : "This checklist is no longer available."}
        </p>
      </>
    );
  const branchDisabledReason = checklistBranchDisabledReason({
    stage: item.effectiveStage,
    linkedChildTaskId: item.linkedChildTaskId,
    canExecute: !!task?.capabilities?.canExecute,
    busy: state.saving,
  });
  const isSource = isBranchedSource(item);
  const preparing =
    item.effectiveStage === "TODO" || item.effectiveStage === "IN_PROGRESS";
  const latest =
    state.historyItemId === item.id
      ? state.history
          .filter((entry) => entry.checklistItemId === item.id)
          .toSorted((a, b) => b.attemptNumber - a.attemptNumber)[0]
      : undefined;
  const changesRequested = preparing && latest?.outcome === "REJECTED";
  const workflowPanel = (
    <ChecklistWorkflowPanel
      item={item}
      task={task}
      summary={summary}
      tab={tab}
      setTab={setTab}
      workflowDraft={workflowDraft}
      setWorkflowDraft={setWorkflowDraft}
    />
  );
  return (
    <div className="work-detail">
      <div className="work-navigation">
        <Link href={safeReturn} className="work-back-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to work
        </Link>
        <TaskBreadcrumbs projectId={projectId} taskId={taskId} includeCurrent />
      </div>
      <header className="work-detail-header mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="work-eyebrow">Checklist item</p>
          <h1>{decodeDisplayText(item.title)}</h1>
          <div className="mt-3">
            <StageBadge stage={item.effectiveStage} delegated={!!isSource} />
          </div>
          {!isSource && task && (
            <div className="work-inherited-people mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <TaskPeople task={task} projectId={projectId} compact />
              <Button
                variant="unstyled"
                className="work-inheritance-link"
                onClick={() => setTab("Task Force")}
                aria-label="View assignments inherited from parent task"
                title="Assignments inherited from parent task"
              >
                <GitBranch size={13} aria-hidden="true" /> Inherited
              </Button>
            </div>
          )}
        </div>
        {(task?.capabilities?.canManage || task?.capabilities?.canExecute) &&
          !isSource && (
            <ActionMenu
              label="Checklist options"
              compact
              ariaLabel="Checklist definition actions"
            >
              {task?.capabilities?.canManage && (
                <ActionMenuItem onClick={() => setEditing(true)}>
                  Edit checklist
                </ActionMenuItem>
              )}
              <ActionMenuItem
                disabled={!!branchDisabledReason}
                onClick={() => setBranching(true)}
              >
                Add child task
              </ActionMenuItem>
            </ActionMenu>
          )}
      </header>
      {state.error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          {successMessage(state.notice)}
        </p>
      )}
      <section className="work-detail-content min-w-0">
        <DetailTabs
          tabs={checklistDetailTabs}
          labels={{
            "Task Information": "Checklist information",
            "Task Resources": "Inputs & references",
            "Task Force": "People",
          }}
          value={tab}
          onChange={setTab}
          counts={{
            "Expected outputs":
              summary?.documents != null
                ? `${summary.documents} ${summary.documents === 1 ? "output" : "outputs"}`
                : undefined,
          }}
        />
        {tab === "Task Information" && (
          <div className="work-detail-grid">
            <div className="work-detail-stack">
              {!isSource && workflowPanel}
              <section className="work-section">
                <h2 className="mb-2 text-sm font-semibold">Requirements</h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {decodeDisplayText(
                    item.description ||
                      "No additional instructions have been provided for this checklist.",
                  )}
                </p>
              </section>
              {task?.description &&
                richEditorValue(task.description)
                  .replace(/<[^>]*>/g, "")
                  .trim() && (
                  <details className="work-parent-context">
                    <summary className="cursor-pointer text-sm font-medium">
                      Parent task context
                    </summary>
                    <div className="mt-3 text-sm leading-relaxed text-slate-600">
                      <RichContent value={task.description} />
                    </div>
                  </details>
                )}
              {isSource ? (
                <div className="rounded-xl border border-violet-100 bg-violet-50 p-5 text-sm leading-relaxed text-violet-900">
                  <p className="mb-2 font-medium">
                    This checklist summarizes linked child work and is
                    read-only.
                  </p>
                  {item.progress && (
                    <p>
                      {item.progress.percent}% complete ·{" "}
                      {formatLabel(item.progress.stage)}
                    </p>
                  )}
                  {item.linkedChildTaskId ? (
                    <Link
                      className="underline underline-offset-4"
                      href={`/projects/${projectId}/tasks/${item.linkedChildTaskId}`}
                    >
                      {decodeDisplayText(
                        state.entities[item.linkedChildTaskId]?.title ??
                          "Open child task",
                      )}{" "}
                      →
                    </Link>
                  ) : (
                    <p>
                      The linked work is unavailable with your current access.
                    </p>
                  )}
                </div>
              ) : (
                <>
                  <section className="work-section work-history">
                    <ChecklistHistory
                      item={item}
                      canReview={task?.capabilities?.canReview ?? false}
                    />
                  </section>
                </>
              )}
              {item.advisories.length > 0 && (
                <ul className="work-advisories">
                  {item.advisories.map((value) => (
                    <li key={value}>
                      {{
                        UNFINISHED_PREDECESSOR: "Waiting on predecessor work",
                        BEFORE_PLANNED_START: "Ahead of the planned start",
                        PLANNED_FINISH_PASSED: "Planned finish date has passed",
                        DEADLINE_RISK: "Deadline at risk",
                      }[value] ?? formatLabel(value)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <aside className="work-section work-sidebar">
              <section>
                <div className="work-section-heading">
                  <h2 className="m-0 text-sm font-semibold">Schedule</h2>
                </div>
                <ScheduleProperties
                  duration={item.durationDays}
                  startConstraint={item.earliestStartDate}
                  schedule={summary}
                />
                <Link
                  className="work-sidebar-link"
                  href={`/projects/${projectId}#timeline`}
                >
                  View project schedule{" "}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </section>
            </aside>
          </div>
        )}
        {tab === "Task Resources" && (
          <div className="grid gap-6">
            <section className="work-section">
              <TaskDocuments
                projectId={projectId}
                taskId={taskId}
                canManage={false}
                canUpload={false}
                heading="Inputs from parent task"
                description="Starter and reference files supplied for this work. These remain owned by the parent task."
              />
            </section>
          </div>
        )}
        {tab === "Expected outputs" && (
          <div className="grid gap-6">
            {preparing && !isSource && workflowPanel}
            <section className="work-section">
              <TaskDocuments
                projectId={projectId}
                taskId={taskId}
                checklistItemId={item.id}
                heading="Expected outputs"
                description="Requirements defined for this checklist. Assignees upload their output files here before submitting them for review."
                canManage={
                  preparing && !!task?.capabilities?.canManage && !isSource
                }
                canUpload={
                  preparing && !!task?.capabilities?.canExecute && !isSource
                }
              />
            </section>
            {(!preparing || changesRequested) && !isSource && (
              <ChecklistHistory item={item} canReview={false} compact />
            )}
            {!preparing && !isSource && workflowPanel}
          </div>
        )}
        {tab === "Task Force" && (
          <section className="work-section grid gap-4">
            <h2 className="m-0 text-sm font-semibold">Task assignments</h2>
            <div className="flex items-start gap-3 rounded-lg border border-emerald-100 bg-emerald-50/70 p-3">
              <GitBranch
                size={17}
                className="mt-0.5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-emerald-950">
                  Inherited from parent task
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                  The parent task supplies this checklist’s assignees and
                  reportee.
                </p>
                <Link
                  className="mt-2 inline-flex max-w-full items-center gap-1 text-sm font-medium text-emerald-800 underline underline-offset-4"
                  aria-label="View parent task assignments"
                  href={`/projects/${projectId}/tasks/${taskId}?section=task-force`}
                >
                  <span className="wrap-anywhere">
                    {decodeDisplayText(
                      task?.title ?? "View parent task assignments",
                    )}
                  </span>
                  <ArrowUpRight
                    size={14}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Assignees complete the work and submit its outputs. The reportee
              reviews each submission and accepts it or requests changes.
            </p>
            {task && <TaskPeople task={task} projectId={projectId} />}
            {item.linkedChildTaskId && (
              <Link
                className="text-sm font-medium text-emerald-800 underline underline-offset-4"
                href={`/projects/${projectId}/tasks/${item.linkedChildTaskId}?section=task-force`}
              >
                View delegated child task assignments →
              </Link>
            )}
          </section>
        )}
      </section>
      {editing && task?.capabilities?.canManage && (
        <TaskFormDialog
          projectId={projectId}
          taskId={taskId}
          onClose={() => setEditing(false)}
        />
      )}
      {branching && (
        <TaskCreateDialog
          projectId={projectId}
          branchFrom={{
            checklistItemId: item.id,
            expectedRevision: item.revision,
          }}
          onClose={() => setBranching(false)}
        />
      )}
    </div>
  );
}
