"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { isBranchedSource } from "../../utils/branched-source";
import { StageBadge } from "@/features/tasks/components/task-detail/detail-ui";
import { Button } from "@/shared/ui/button";
import { ChevronRight, ListChecks } from "lucide-react";
import Link from "next/link";
import type { ChecklistItem, TaskSummary } from "../../interfaces/task-types";

export function TaskChecklistSection({
  items,
  completed,
  showCompleted,
  setShowCompleted,
  task,
  projectId,
  taskId,
  loading = false,
}: {
  items: ChecklistItem[];
  completed: number;
  showCompleted: boolean;
  setShowCompleted: (value: boolean) => void;
  task: TaskSummary;
  projectId: string;
  taskId: string;
  loading?: boolean;
}) {
  if (loading)
    return (
      <section className="work-section" aria-busy="true">
        <h2>Checklist</h2>
        <p role="status">Loading checklist items…</p>
      </section>
    );
  return (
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
        Assignees submit each checklist for review. This task’s progress updates
        as the reportee accepts the work.
      </p>
      <div className="grid gap-3">
        {items
          .filter(
            (item) =>
              showCompleted ||
              (item.progress?.stage ?? item.effectiveStage) !== "DONE",
          )
          .map((item) => (
            <article key={item.id} className="min-w-0">
              <Link
                className="work-checklist-row group flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-emerald-200 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-emerald-700"
                href={`/projects/${projectId}/tasks/${taskId}/checklists/${item.id}`}
                aria-label={decodeDisplayText(item.title)}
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
                      {decodeDisplayText(item.title)}
                    </span>
                    <StageBadge
                      stage={item.progress?.stage ?? item.effectiveStage}
                      delegated={isBranchedSource(item)}
                    />
                  </div>
                  {item.progress && (
                    <p className="mt-1 text-xs text-violet-700">
                      {item.progress.percent}% complete
                    </p>
                  )}
                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {decodeDisplayText(item.description)}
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
                    {decodeDisplayText(
                      task?.children?.find(
                        (child) => child.id === item.linkedChildTaskId,
                      )?.title ?? "Open child task",
                    )}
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
          {task.children?.length
            ? "This task has no checklist items of its own. Its progress comes from child tasks; complete and review their checklist work."
            : "No checklist work is defined. Without checklist or child-task work, this task stays To do at 0% and cannot be submitted or reviewed on its own."}
          {!task.children?.length &&
            (task.capabilities?.canManage
              ? " Use Add work → Checklist item to define reviewable work."
              : " Ask the task manager to define reviewable checklist work.")}
        </p>
      )}
    </section>
  );
}
