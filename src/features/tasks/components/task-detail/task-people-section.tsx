"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { TaskAssignmentStatus } from "@/features/tasks/components/assignments/assignment-requests";
import { TaskPeople } from "@/features/tasks/components/task-people";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import type { ChecklistItem, TaskSummary } from "../../interfaces/task-types";

export function TaskPeopleSection({
  projectId,
  taskId,
  task,
  setEditing,
  items,
  parentTitle,
}: {
  items: ChecklistItem[];
  parentTitle: string | undefined;
  projectId: string;
  taskId: string;
  task: TaskSummary;
  setEditing: (value: boolean) => void;
}) {
  return (
    <div className="work-section grid gap-6">
      <section>
        <div className="work-section-heading">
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
        <p className="mb-4 text-sm leading-relaxed text-slate-600">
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
                {decodeDisplayText(parentTitle ?? "Open parent task")}
              </Link>
            </li>
          )}
          {task?.children?.map((child) => (
            <li key={child.id}>
              <Link
                className="block rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                href={`/projects/${projectId}/tasks/${child.id}`}
              >
                {decodeDisplayText(child.title)}{" "}
                <span className="text-xs text-slate-500">
                  · Child task
                  {items.some((item) => item.linkedChildTaskId === child.id)
                    ? " from a checklist"
                    : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {!task?.parentTaskId && !task?.children?.length && (
          <p className="text-sm text-slate-500">No parent or child tasks.</p>
        )}
      </section>
    </div>
  );
}
