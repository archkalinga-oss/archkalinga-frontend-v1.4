"use client";
import { TaskAssignmentStatus } from "./assignments/AssignmentRequests";
import { richEditorValue } from "@/shared/components/rich-value";
import { Progress } from "@/shared/ui/progress";
import { CreateTaskForm } from "./create-task/forms/create-task-form";
import { ActivityPanel } from "./task-detail/activity-panel";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import {
  ClassificationProperties,
  ScheduleProperties,
  useDetailFacts,
} from "./task-detail/detail-properties";
import {
  DetailTabs,
  useDetailTab,
  workDetailTabs,
  StageBadge,
  TaskBreadcrumbs,
} from "./task-detail/detail-ui";
import { userMessage, successMessage } from "@/shared/lib/user-message";

import { RichContent } from "@/shared/components/rich-content";
import { TaskManagement } from "./TaskManagement";
import { TaskPeople } from "./TaskPeople";
import Link from "next/link";
import {
  ChevronRight,
  MessageSquare,
  FileText,
  ListChecks,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadTask } from "./taskThunks";
import { TaskDocuments } from "@/features/documents/TaskDocuments";
import { TaskChangeRequests } from "@/features/change-requests/TaskChangeRequests";
export function TaskDetailPage({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tasks);
  const task = state.entities[taskId];
  const documents = useAppSelector((s) => s.documents.list);
  const [tab, setTab, requestedSection] = useDetailTab();
  const [requests, setRequests] = useState(
    requestedSection === "change-requests",
  );
  const [editing, setEditing] = useState(false);
  const [showCompleted, setShowCompleted] = useState(true);
  const [activity, setActivity] = useState(requestedSection === "discussion");
  const facts = useDetailFacts(projectId, taskId);
  useEffect(() => {
    const request = dispatch(loadTask({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, state.version]);
  function startEditing() {
    setEditing(true);
  }
  const items = (state.taskChecklistIds[taskId] ?? [])
    .map((id) => state.checklists[id])
    .filter(Boolean);
  const completed = items.filter(
    (item) =>
      item.effectiveStage === "DONE" ||
      (item.linkedChildTaskId &&
        (state.entities[item.linkedChildTaskId]?.stage ??
          task?.children?.find((child) => child.id === item.linkedChildTaskId)
            ?.stage) === "DONE"),
  ).length;
  if (!task)
    return (
      <>
        <TaskBreadcrumbs projectId={projectId} taskId={taskId} />
        <p
          className="mt-5 text-sm text-slate-600"
          role={state.detailErrors[taskId] ? "alert" : "status"}
        >
          {state.detailErrors[taskId]
            ? userMessage(
                state.detailErrors[taskId],
                "This task could not load.",
              )
            : "Loading task…"}
        </p>
      </>
    );
  return (
    <div className="work-detail">
      <TaskBreadcrumbs projectId={projectId} taskId={taskId} />
      <header
        className={`mb-6 flex flex-wrap items-start justify-between gap-4 ${activity ? "xl:mr-[420px]" : ""}`}
      >
        <div className="min-w-[min(100%,280px)] flex-1">
          <p className="work-eyebrow">Task</p>
          <h1 className="break-words" aria-label={task?.title}>
            {task?.capabilities?.canManage ? (
              <Button
                variant="unstyled"
                type="button"
                aria-label="Edit task title"
                className="!border-0 !bg-transparent !p-0 !text-left !text-inherit !font-inherit hover:!text-emerald-800"
                onClick={() => startEditing()}
              >
                {task.title}
              </Button>
            ) : (
              (task?.title ?? "Loading task…")
            )}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <StageBadge stage={task?.stage} />
            <Progress
              className="w-28"
              max={100}
              value={task?.percent ?? 0}
              aria-label="Task completion"
            />
            <span className="text-xs text-slate-600">
              {task?.percent ?? 0}% complete
            </span>
          </div>
          <div className="mt-5">
            <TaskPeople task={task} projectId={projectId} compact />
          </div>
        </div>
        <div className="work-header-actions flex flex-wrap items-center gap-2">
          {task.capabilities?.canManage && (
            <Button onClick={() => setEditing(true)}>Edit task</Button>
          )}
          <Button
            variant="ghost"
            aria-expanded={activity}
            onClick={() => setActivity(!activity)}
          >
            <MessageSquare size={15} aria-hidden="true" />
            Activity & comments
            {facts?.comments != null ? ` · ${facts.comments}` : ""}
          </Button>
          <Button variant="ghost" onClick={() => setRequests(true)}>
            <FileText size={15} aria-hidden="true" />
            Change requests
            {facts?.openRequests ? ` · ${facts.openRequests} open` : ""}
          </Button>
          {task && (
            <TaskManagement
              task={task}
              projectId={projectId}
              onEditTask={() => setEditing(true)}
            />
          )}
        </div>
      </header>
      {state.detailErrors[taskId] && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {userMessage(state.detailErrors[taskId], "This task could not load.")}{" "}
          <Button
            variant="ghost"
            onClick={() => void dispatch(loadTask({ projectId, taskId }))}
          >
            Retry
          </Button>
        </p>
      )}
      {state.error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {userMessage(
            state.error,
            "We couldn’t save that change. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p role="status" className="mb-4 text-xs text-emerald-700">
          {successMessage(state.notice)}
        </p>
      )}
      <section
        className={`work-detail-content min-w-0 ${activity ? "xl:mr-[420px]" : ""}`}
      >
        <DetailTabs
          tabs={workDetailTabs}
          value={tab}
          onChange={setTab}
          labels={{
            "Task Resources": "Files & resources",
            "Task Force": "People",
          }}
        />
        {tab === "Task Information" && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_248px]">
            <div className="grid min-w-0 gap-6">
              <section className="work-section">
                <h2 className="mb-3 text-sm font-semibold">Description</h2>
                <div
                  role={task?.capabilities?.canManage ? "button" : undefined}
                  tabIndex={task?.capabilities?.canManage ? 0 : undefined}
                  aria-label={
                    task?.capabilities?.canManage
                      ? "Edit task description"
                      : undefined
                  }
                  onClick={() => {
                    if (task?.capabilities?.canManage) startEditing();
                  }}
                  onKeyDown={(e) => {
                    if (
                      task?.capabilities?.canManage &&
                      ["Enter", " "].includes(e.key)
                    ) {
                      e.preventDefault();
                      startEditing();
                    }
                  }}
                  className="rounded-lg py-1 text-sm leading-7 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
                >
                  {task?.description &&
                  richEditorValue(task.description)
                    .replace(/<[^>]*>/g, "")
                    .trim() ? (
                    <RichContent value={task.description} />
                  ) : (
                    <span className="text-slate-500">
                      + Add a description to explain the goal and expected
                      outcome.
                    </span>
                  )}
                </div>
              </section>
              <section className="work-section">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="m-0 text-sm font-semibold">
                    Checklist{" "}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {completed} of {items.length} completed
                    </span>
                  </h2>
                  {completed > 0 && (
                    <Button
                      variant="ghost"
                      onClick={() => setShowCompleted(!showCompleted)}
                    >
                      {showCompleted ? "Hide completed" : "Show completed"}
                    </Button>
                  )}
                </div>
                <p className="mb-3 text-xs leading-relaxed text-slate-500">
                  Assignees submit each checklist for review. This task’s
                  progress updates as the reportee accepts the work.
                </p>
                <div className="divide-y divide-slate-100">
                  {items
                    .filter(
                      (item) =>
                        showCompleted ||
                        !(
                          item.effectiveStage === "DONE" ||
                          (item.linkedChildTaskId &&
                            task?.children?.find(
                              (child) => child.id === item.linkedChildTaskId,
                            )?.stage === "DONE")
                        ),
                    )
                    .map((item) => (
                      <article key={item.id} className="py-1.5 first:pt-0">
                        <Link
                          className="work-checklist-row group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-emerald-200 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-emerald-700"
                          href={`/projects/${projectId}/tasks/${taskId}/checklists/${item.id}`}
                          aria-label={item.title}
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700"
                          >
                            <ListChecks size={19} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-800 group-hover:text-emerald-800">
                                {item.title}
                              </span>
                              <StageBadge
                                stage={item.effectiveStage}
                                delegated={!!item.linkedChildTaskId}
                              />
                            </div>
                            {item.description && (
                              <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <ChevronRight
                            className="size-4 shrink-0 text-slate-500"
                            aria-hidden="true"
                          />
                        </Link>
                        {item.linkedChildTaskId ? (
                          <Link
                            className="mt-2 flex items-center justify-between rounded-lg bg-violet-50 p-3 text-xs text-violet-900"
                            href={`/projects/${projectId}/tasks/${item.linkedChildTaskId}`}
                          >
                            <span>
                              {task?.children?.find(
                                (child) => child.id === item.linkedChildTaskId,
                              )?.title ?? "Open child task"}
                            </span>
                            <span>
                              {task?.children?.find(
                                (child) => child.id === item.linkedChildTaskId,
                              )?.percent ?? 0}
                              % →
                            </span>
                          </Link>
                        ) : null}
                      </article>
                    ))}
                </div>
                {!items.length && (
                  <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                    No checklist items yet. Use Add to break this task into
                    reviewable work.
                  </p>
                )}
              </section>
            </div>
            <aside className="work-section work-sidebar grid gap-5">
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="m-0 text-sm font-semibold">Schedule</h2>
                  {task?.capabilities?.canManage && (
                    <Button
                      variant="ghost"
                      aria-label="Edit task schedule"
                      onClick={() => setEditing(true)}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                <ScheduleProperties
                  duration={task?.durationDays}
                  startConstraint={task?.earliestStartDate}
                  schedule={facts}
                />
                <Link
                  className="mt-4 inline-block text-xs text-emerald-800 underline"
                  href={`/projects/${projectId}/tasks?view=gantt`}
                >
                  View project schedule
                </Link>
              </section>
              {task && (
                <ClassificationProperties
                  task={task}
                  projectId={projectId}
                  onEdit={() => setEditing(true)}
                />
              )}
            </aside>
          </div>
        )}
        {tab === "Task Resources" && (
          <div className="grid gap-6">
            <TaskDocuments
              projectId={projectId}
              taskId={taskId}
              kind="STARTER"
              heading="Inputs provided"
              description="Starter files and instructions supplied to carry out this task and its checklists."
              canManage={task?.capabilities?.canManage ?? false}
            />

            <TaskDocuments
              projectId={projectId}
              taskId={taskId}
              kind="REFERENCE"
              canManage={task?.capabilities?.canManage ?? false}
            />
            <section className="border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-sm font-semibold">
                Expected checklist outputs
              </h2>
              {items.some((item) => !item.linkedChildTaskId) ? (
                <ul className="grid gap-2">
                  {items
                    .filter((item) => !item.linkedChildTaskId)
                    .map((item) => {
                      const deliverables = documents.filter(
                        ({ document }) =>
                          document.taskId === taskId &&
                          document.checklistItemId === item.id &&
                          document.kind === "DELIVERABLE" &&
                          !document.deletedAt,
                      );
                      return (
                        <li
                          key={item.id}
                          className="rounded-lg border border-slate-200 px-3 py-2"
                        >
                          <Link
                            className="block text-sm font-medium text-emerald-800 hover:underline"
                            href={`/projects/${projectId}/tasks/${taskId}/checklists/${item.id}?section=task-resources`}
                          >
                            {item.title}{" "}
                            <span className="sr-only">deliverables</span> →
                          </Link>
                          {deliverables.length > 0 && (
                            <ul className="mt-1 grid gap-1 text-xs text-slate-600">
                              {deliverables.map(({ document, definition }) => (
                                <li key={document.id}>{definition.name}</li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No checklist deliverables to open.
                </p>
              )}
            </section>
          </div>
        )}
        {tab === "Task Force" && (
          <div className="work-section grid gap-6">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="m-0 text-sm font-semibold">Task assignments</h2>
                {task?.capabilities?.canManage && (
                  <Button
                    variant="ghost"
                    aria-label="Edit task assignments"
                    onClick={() => setEditing(true)}
                  >
                    Edit
                  </Button>
                )}
              </div>
              <p className="text-sm text-slate-600">
                Assignees carry out the checklists and submit their outputs. The
                reportee reviews submissions and manages the work definition.
              </p>
              {task && <TaskPeople task={task} projectId={projectId} />}
              {task?.capabilities?.canManage && (
                <TaskAssignmentStatus projectId={projectId} taskId={taskId} />
              )}
            </section>

            <section className="border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-sm font-semibold">Task relationships</h2>
              <ul className="grid gap-2">
                {task?.parentTaskId && (
                  <li>
                    <Link
                      className="text-sm text-emerald-800 underline"
                      href={`/projects/${projectId}/tasks/${task.parentTaskId}`}
                    >
                      Parent task:{" "}
                      {state.entities[task.parentTaskId]?.title ??
                        "Open parent task"}
                    </Link>
                  </li>
                )}
                {task?.children?.map((child) => (
                  <li key={child.id}>
                    <Link
                      className="block rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                      href={`/projects/${projectId}/tasks/${child.id}`}
                    >
                      {child.title}{" "}
                      <span className="text-xs text-slate-500">
                        · Child task
                        {items.some(
                          (item) => item.linkedChildTaskId === child.id,
                        )
                          ? " from a checklist"
                          : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {!task?.parentTaskId && !task?.children?.length && (
                <p className="text-sm text-slate-500">
                  No parent or child tasks.
                </p>
              )}
            </section>
          </div>
        )}
      </section>
      <Modal
        open={requests}
        onOpenChange={setRequests}
        title="Change requests"
        wide
      >
        {requests && (
          <TaskChangeRequests projectId={projectId} taskId={taskId} />
        )}
      </Modal>
      {activity && (
        <ActivityPanel
          projectId={projectId}
          taskId={taskId}
          onClose={() => setActivity(false)}
        />
      )}
      {editing && task.capabilities?.canManage && (
        <CreateTaskForm
          projectId={projectId}
          taskId={taskId}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
