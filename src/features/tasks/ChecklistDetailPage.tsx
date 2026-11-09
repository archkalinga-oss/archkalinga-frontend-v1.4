"use client";
import { userMessage, successMessage } from "@/shared/lib/user-message";

import Link from "next/link";
import { ArrowUpRight, GitBranch } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  DetailTabs,
  useDetailTab,
  workDetailTabs,
  StageBadge,
  TaskBreadcrumbs,
} from "./task-detail/detail-ui";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { TaskPeople } from "./TaskPeople";
import {
  ScheduleProperties,
  useDetailFacts,
} from "./task-detail/detail-properties";
import { Button } from "@/shared/ui/button";
import { RichContent } from "@/shared/components/rich-content";
import { richEditorValue } from "@/shared/components/rich-value";
import { checklistNextAction, correctionFileState } from "./checklist-workflow";
import { TaskDocuments } from "@/features/documents/TaskDocuments";
import { loadTask } from "./taskThunks";
import { loadChecklistHistory } from "./taskManagementThunks";
import {
  ChecklistActions,
  type ChecklistActionDraft,
} from "./ChecklistActions";
import { ChecklistHistory } from "./ChecklistHistory";
import { CreateTaskForm } from "./create-task/forms/create-task-form";
import { TaskCreateDialog } from "./TaskCreateDialog";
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
  const state = useAppSelector((s) => s.tasks);
  const item = state.checklists[itemId];
  const task = state.entities[taskId];
  const [tab, setTab] = useDetailTab();
  const [workflowDraft, setWorkflowDraft] =
    useState<Partial<ChecklistActionDraft>>();
  const [editing, setEditing] = useState(false);
  const [branching, setBranching] = useState(false);
  const facts = useDetailFacts(projectId, taskId, itemId);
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
  const missingDeliverables =
    facts?.deliverables.filter((file) => file.uploaded === false).length ?? 0;
  const uncheckedDeliverables =
    facts?.deliverables.filter((file) => file.uploaded === null).length ?? 0;
  const uploadedDeliverables =
    facts?.deliverables.filter((file) => file.uploaded === true).length ?? 0;
  const preparing =
    item.effectiveStage === "TODO" || item.effectiveStage === "IN_PROGRESS";
  const canSubmit = item.capabilities.some(
    (capability) => capability.action === "SUBMIT" && capability.allowed,
  );
  const latest =
    state.historyItemId === item.id
      ? state.history
          .filter((entry) => entry.checklistItemId === item.id)
          .toSorted((a, b) => b.attemptNumber - a.attemptNumber)[0]
      : undefined;
  const changesRequested = preparing && latest?.outcome === "REJECTED";
  const correctionFiles =
    changesRequested && facts && latest
      ? correctionFileState(facts.deliverables, latest.evidence)
      : "unknown";
  const reviewerName =
    state.members?.items.find(
      (member) => member.membershipId === task?.reporteeMembershipId,
    )?.displayName ??
    task?.reportee?.displayName ??
    "the task’s reportee";
  const preferDeliverables =
    item.effectiveStage === "IN_PROGRESS" &&
    (missingDeliverables > 0 ||
      (changesRequested && correctionFiles === "unchanged")) &&
    !!task?.capabilities?.canExecute;
  const workflowPanel = (
    <section className="work-handoff mb-5 rounded-2xl border p-4 sm:p-5">
      <h2 className="mb-2 text-sm font-semibold">
        {changesRequested ? "Changes requested" : checklistNextAction(item)}
      </h2>
      <p className="mb-3 text-sm leading-relaxed text-slate-600">
        {item.effectiveStage === "IN_REVIEW"
          ? `Next: ${reviewerName} reviews the captured submission. Acceptance marks this checklist done; requesting changes returns it for corrections.`
          : item.effectiveStage === "DONE"
            ? "The submitted work was accepted. Its evidence and review decision remain in submission history."
            : changesRequested
              ? canSubmit
                ? `Next: address the reviewer’s feedback, update the relevant outputs, then resubmit to ${reviewerName}.`
                : "Next: the assignees address your feedback and resubmit the corrected work."
              : canSubmit
                ? `Next: complete the requirements and expected outputs, then submit to ${reviewerName}.`
                : "Next: the parent task’s assignees complete this checklist and submit its outputs for review."}
      </p>
      {changesRequested && latest?.decisionReason && (
        <p className="mb-3 whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <strong>Reviewer feedback:</strong> {latest.decisionReason}
        </p>
      )}
      {changesRequested && correctionFiles !== "unknown" && (
        <p className="mb-3 text-sm text-slate-600">
          {correctionFiles === "unchanged"
            ? "The uploaded files are unchanged from the returned submission. Update the relevant files before resubmitting."
            : "Files have changed since this submission was returned. Check the reviewer’s feedback before resubmitting."}
        </p>
      )}
      {preparing && (
        <p className="text-sm text-slate-700">
          {!facts
            ? "Checking deliverables…"
            : facts.documents === null
              ? "Deliverable requirements unavailable"
              : facts.documents === 0
                ? "No file outputs defined for this checklist."
                : `${uploadedDeliverables} of ${facts.documents} ${facts.documents === 1 ? "output" : "outputs"} uploaded${uncheckedDeliverables ? ` · ${uncheckedDeliverables} could not be checked` : ""}`}
        </p>
      )}
      {tab !== "Task Resources" && (
        <p className="mt-2 text-xs text-slate-500">
          Inputs and expected outputs are together in Files & deliverables.
        </p>
      )}
      <ChecklistActions
        item={item}
        draft={workflowDraft}
        onDraftChange={(patch) =>
          setWorkflowDraft((previous) => ({
            ...previous,
            ...patch,
          }))
        }
        resubmitting={changesRequested}
        missingDeliverables={preparing ? missingDeliverables : 0}
        preferDeliverables={preferDeliverables}
        deliverablesAction={
          tab !== "Task Resources" &&
          preparing &&
          facts?.documents !== 0 && (
            <Button
              variant={preferDeliverables ? "primary" : "secondary"}
              onClick={() => setTab("Task Resources")}
            >
              {preferDeliverables
                ? changesRequested && missingDeliverables === 0
                  ? "Review and update files"
                  : "Add missing files"
                : "View deliverables"}
            </Button>
          )
        }
      />
    </section>
  );
  return (
    <div className="work-detail">
      <TaskBreadcrumbs projectId={projectId} taskId={taskId} includeCurrent />
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="work-eyebrow">Checklist item</p>
          <h1>{item.title}</h1>
          <p className="mt-2 text-sm text-slate-600">
            Part of task:{" "}
            <Link
              className="font-medium text-emerald-800 hover:underline"
              href={`/projects/${projectId}/tasks/${taskId}`}
            >
              {task?.title ?? "View parent task"}
            </Link>
          </p>
          <div className="mt-3">
            <StageBadge
              stage={item.effectiveStage}
              delegated={!!item.linkedChildTaskId}
            />
          </div>
          {!item.linkedChildTaskId && task && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <TaskPeople task={task} projectId={projectId} compact />
              <Button
                variant="ghost"
                className="min-h-7 px-1.5 py-1 text-emerald-800"
                onClick={() => setTab("Task Force")}
                aria-label="View assignments inherited from parent task"
                title="Assignments inherited from parent task"
              >
                <GitBranch size={13} aria-hidden="true" /> Inherited
              </Button>
            </div>
          )}
        </div>
        {task?.capabilities?.canManage && !item.linkedChildTaskId && (
          <ActionMenu
            label="Checklist options"
            compact
            ariaLabel="Checklist definition actions"
          >
            <ActionMenuItem
              onClick={() => {
                setEditing(true);
              }}
            >
              Edit checklist
            </ActionMenuItem>
            {!["IN_REVIEW", "DONE"].includes(item.effectiveStage ?? "") && (
              <ActionMenuItem onClick={() => setBranching(true)}>
                Convert to child task
              </ActionMenuItem>
            )}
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
          tabs={workDetailTabs}
          labels={{
            "Task Information": "Checklist information",
            "Task Resources": "Files & deliverables",
            "Task Force": "People",
          }}
          value={tab}
          onChange={setTab}
          counts={{
            "Task Resources": facts?.documents
              ? `${facts.documents} ${facts.documents === 1 ? "output" : "outputs"}`
              : undefined,
          }}
        />
        {tab === "Task Information" && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_248px]">
            <div className="min-w-0">
              {!item.linkedChildTaskId && workflowPanel}
              <section className="work-section mb-5">
                <h2 className="mb-2 text-sm font-semibold">Requirements</h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {item.description ||
                    "No additional instructions have been provided for this checklist."}
                </p>
              </section>
              {task?.description &&
                richEditorValue(task.description)
                  .replace(/<[^>]*>/g, "")
                  .trim() && (
                  <details className="my-4 rounded-lg border border-slate-200 p-3">
                    <summary className="cursor-pointer text-sm font-medium">
                      Parent task context
                    </summary>
                    <div className="text-sm leading-relaxed text-slate-600">
                      <RichContent value={task.description} />
                    </div>
                  </details>
                )}
              {item.linkedChildTaskId ? (
                <div className="my-5 rounded-lg bg-violet-50 p-4 text-sm text-violet-900">
                  <p className="mb-2 font-medium">
                    This work continues in a child task.
                  </p>
                  <Link
                    className="underline underline-offset-4"
                    href={`/projects/${projectId}/tasks/${item.linkedChildTaskId}`}
                  >
                    {state.entities[item.linkedChildTaskId]?.title ??
                      "Open child task"}{" "}
                    →
                  </Link>
                </div>
              ) : (
                <>
                  <ChecklistHistory
                    item={item}
                    canReview={task?.capabilities?.canReview ?? false}
                  />
                </>
              )}
              {item.advisories.length > 0 && (
                <ul className="mb-4 rounded-lg bg-amber-50 p-4 text-xs text-amber-800">
                  {item.advisories.map((value) => (
                    <li key={value}>{value.replaceAll("_", " ")}</li>
                  ))}
                </ul>
              )}
            </div>
            <aside className="work-section work-sidebar">
              <section>
                <h2 className="mb-3 text-sm font-semibold">Schedule</h2>
                <ScheduleProperties
                  duration={item.durationDays}
                  startConstraint={item.earliestStartDate}
                  schedule={facts}
                />
              </section>
            </aside>
          </div>
        )}
        {tab === "Task Resources" && (
          <div className="grid gap-6">
            {preparing && !item.linkedChildTaskId && workflowPanel}
            <TaskDocuments
              projectId={projectId}
              taskId={taskId}
              canManage={false}
              canUpload={false}
              heading="Inputs from parent task"
              description="Starter and reference files supplied for this work. These remain owned by the parent task."
            />
            <section className="border-t border-slate-200 pt-5">
              <TaskDocuments
                projectId={projectId}
                taskId={taskId}
                checklistItemId={item.id}
                heading="Expected outputs"
                description="Requirements defined for this checklist. Assignees upload their output files here before submitting them for review."
                canManage={
                  preparing &&
                  !!task?.capabilities?.canManage &&
                  !item.linkedChildTaskId
                }
                canUpload={
                  preparing &&
                  !!task?.capabilities?.canExecute &&
                  !item.linkedChildTaskId
                }
              />
            </section>
            {(!preparing || changesRequested) && !item.linkedChildTaskId && (
              <ChecklistHistory item={item} canReview={false} compact />
            )}
            {!preparing && !item.linkedChildTaskId && workflowPanel}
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
                    {task?.title ?? "View parent task assignments"}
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
        <CreateTaskForm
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
