"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { workDetailTabs } from "@/features/tasks/constants/detail-tabs";
import { useDetailTab } from "@/features/tasks/hooks/task-detail/use-detail-tab";
import { richEditorValue } from "@/shared/components/rich-value";
import { successMessage, userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { useTaskDetailSummary } from "../hooks/task-detail/use-task-detail-summary";
import { ActivityPanel } from "./task-detail/activity-panel";
import {
  ClassificationProperties,
  ScheduleProperties,
} from "./task-detail/detail-properties";
import {
  DetailTabs,
  StageBadge,
  TaskBreadcrumbs,
} from "./task-detail/detail-ui";
import { TaskFormDialog } from "./task-form/task-form-dialog";
import { TaskFormStep } from "../enums/task-form-step";
import { taskEditAccess } from "../utils/task-edit-access";

import { TaskChangeRequests } from "@/features/change-requests/components/task-change-requests";
import { TaskChecklistSection } from "@/features/tasks/components/task-detail/task-checklist-section";
import { TaskPeopleSection } from "@/features/tasks/components/task-detail/task-people-section";
import { TaskResourcesSection } from "@/features/tasks/components/task-detail/task-resources-section";
import { RichContent } from "@/shared/components/rich-content";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { MessageSquare, ArrowLeft, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { selectTaskChecklists } from "../selectors/task-selectors";
import { loadTask } from "../thunks/task-thunks";
import { TaskManagement } from "./task-management";
import { TaskPeople } from "./task-people";
export function TaskDetailPage({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const returnTo = useSearchParams().get("returnTo");
  const safeReturn =
    returnTo?.startsWith(`/projects/${projectId}/tasks?`) ||
    returnTo === `/projects/${projectId}/tasks`
      ? returnTo
      : `/projects/${projectId}/tasks`;
  const state = useAppSelector((s) => s.tasks);
  const task = state.entities[taskId];
  const documents = useAppSelector((s) => s.documents.list);
  const [tab, setTab, requestedSection] = useDetailTab();
  const [editing, setEditing] = useState(false);
  const [editStep, setEditStep] = useState<number>(TaskFormStep.Details);
  const [showCompleted, setShowCompleted] = useState(true);
  const [activity, setActivity] = useState(requestedSection === "discussion");
  const summary = useTaskDetailSummary(projectId, taskId);
  const editAccess = taskEditAccess(state, taskId);
  if (editing && editAccess === "denied") {
    // A completed denial ends the draft session; pending rechecks do not.
    setEditing(false);
    setEditStep(TaskFormStep.Details);
  }
  useEffect(() => {
    const request = dispatch(loadTask({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, state.version]);
  function startEditing(step: number = TaskFormStep.Details) {
    setEditStep(step);
    setEditing(true);
  }
  const items = useAppSelector((state) => selectTaskChecklists(state, taskId));
  const completed = items.filter(
    (item) => (item.progress?.stage ?? item.effectiveStage) === "DONE",
  ).length;
  // Keep the resource-keyed draft owner mounted through authorization refreshes.
  // The form itself gates its protected fields on fresh task permissions.
  if (editing)
    return (
      <TaskFormDialog
        inline
        projectId={projectId}
        taskId={taskId}
        initialStep={editStep}
        onClose={() => {
          setEditing(false);
          setEditStep(TaskFormStep.Details);
        }}
      />
    );
  if (!task || state.detailDenied[taskId])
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
    <div className={`work-detail ${activity ? "work-detail--activity" : ""}`}>
      <div className="work-navigation">
        <Link href={safeReturn} className="work-back-link">
          <ArrowLeft size={14} aria-hidden="true" /> Back to work
        </Link>
        <TaskBreadcrumbs projectId={projectId} taskId={taskId} />
      </div>
      <header
        className={`work-detail-header mb-6 flex flex-wrap items-start justify-between gap-4 ${activity ? "xl:mr-[420px]" : ""}`}
      >
        <div className="min-w-[min(100%,280px)] flex-1">
          <p className="work-eyebrow">Task</p>
          <h1
            className="break-words"
            aria-label={decodeDisplayText(task?.title)}
          >
            {task?.capabilities?.canManage ? (
              <Button
                variant="unstyled"
                type="button"
                aria-label="Edit task title"
                className="!border-0 !bg-transparent !p-0 !text-left !text-inherit !font-inherit hover:!text-emerald-800"
                onClick={() => startEditing()}
              >
                {decodeDisplayText(task.title)}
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
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit all details
            </Button>
          )}
          <Button
            variant="ghost"
            aria-expanded={activity}
            onClick={() => setActivity(!activity)}
          >
            <MessageSquare size={15} aria-hidden="true" />
            Activity & comments
            {decodeDisplayText(
              summary?.comments != null ? ` · ${summary.comments}` : "",
            )}
          </Button>
          {task && (
            <TaskManagement
              task={task}
              projectId={projectId}
              onEditTask={() => startEditing(TaskFormStep.Checklists)}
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
        <nav aria-label="Task workflow" className="work-context-links">
          <Link
            className="work-context-link"
            href={`/projects/${projectId}/tasks?view=board`}
          >
            <PanelsTopLeft size={14} aria-hidden="true" /> View on Kanban
          </Link>
        </nav>
        <DetailTabs
          tabs={workDetailTabs}
          value={tab}
          onChange={setTab}
          labels={{
            "Task Force": "People",
          }}
        />
        {tab === "Task Information" && (
          <div className="work-detail-grid">
            <div className="grid min-w-0 gap-6">
              <section className="work-section">
                <h2 className="mb-3 text-sm font-semibold">Description</h2>
                <div
                  role={task?.capabilities?.canManage ? "button" : undefined}
                  tabIndex={task?.capabilities?.canManage ? 0 : undefined}
                  aria-label={decodeDisplayText(
                    task?.capabilities?.canManage
                      ? "Edit task description"
                      : undefined,
                  )}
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
              <TaskChecklistSection
                loading={
                  !!state.detailLoading[taskId] ||
                  !state.taskChecklistIds[taskId]
                }
                items={items}
                completed={completed}
                showCompleted={showCompleted}
                setShowCompleted={setShowCompleted}
                task={task}
                projectId={projectId}
                taskId={taskId}
              />
            </div>
            <aside className="work-section work-sidebar grid gap-5">
              <section>
                <div className="work-section-heading">
                  <h2 className="m-0 text-sm font-semibold">Schedule</h2>
                  {task?.capabilities?.canManage && (
                    <Button
                      variant="ghost"
                      aria-label="Edit task schedule"
                      onClick={() => startEditing(TaskFormStep.Schedule)}
                    >
                      Edit
                    </Button>
                  )}
                </div>
                <ScheduleProperties
                  taskDuration
                  derived={items.length > 0 || !!task.children?.length}
                  duration={task?.durationDays}
                  startConstraint={task?.earliestStartDate}
                  schedule={summary}
                />
                <Link
                  className="work-sidebar-link"
                  href={`/projects/${projectId}#timeline`}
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
        {tab === "Documents" && (
          <TaskResourcesSection
            projectId={projectId}
            taskId={taskId}
            task={task}
            items={items}
            documents={documents}
          />
        )}
        {tab === "Change requests" && (
          <section
            className="work-section grid gap-4"
            aria-label="Task change requests"
          >
            <h2 className="text-sm font-semibold">Change requests</h2>
            <TaskChangeRequests projectId={projectId} taskId={taskId} />
          </section>
        )}
        {tab === "Task Force" && (
          <TaskPeopleSection
            items={items}
            parentTitle={
              task.parentTaskId
                ? state.entities[task.parentTaskId]?.title
                : undefined
            }
            projectId={projectId}
            taskId={taskId}
            task={task}
            setEditing={(value) => {
              if (value) startEditing(TaskFormStep.Assignments);
              else setEditing(false);
            }}
          />
        )}
      </section>
      {activity && (
        <ActivityPanel
          projectId={projectId}
          taskId={taskId}
          onClose={() => setActivity(false)}
        />
      )}
    </div>
  );
}
