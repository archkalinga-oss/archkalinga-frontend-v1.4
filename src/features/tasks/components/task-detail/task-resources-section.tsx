"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { TaskDocuments } from "@/features/documents/components/task-documents";
import type { RootState } from "@/store/store";
import Link from "next/link";
import type { ChecklistItem, TaskSummary } from "../../interfaces/task-types";

export function TaskResourcesSection({
  projectId,
  taskId,
  task,
  items,
  documents,
}: {
  projectId: string;
  taskId: string;
  task: TaskSummary;
  items: ChecklistItem[];
  documents: RootState["documents"]["list"];
}) {
  return (
    <div className="grid gap-6">
      <section className="work-section">
        <TaskDocuments
          projectId={projectId}
          taskId={taskId}
          kind="STARTER"
          heading="Inputs provided"
          description="Starter files and instructions supplied to carry out this task and its checklists."
          canManage={task?.capabilities?.canManage ?? false}
        />
      </section>

      <section className="work-section">
        <TaskDocuments
          projectId={projectId}
          taskId={taskId}
          kind="REFERENCE"
          canManage={task?.capabilities?.canManage ?? false}
        />
      </section>
      <section className="work-section">
        <h2 className="mb-3 text-sm font-semibold">
          Expected checklist outputs
        </h2>
        <p className="mb-4 text-sm text-slate-600">
          Open a checklist to upload its outputs and submit them for review.
          Accepted submissions keep the exact files that were reviewed, even
          after a newer upload.
        </p>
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
                      {decodeDisplayText(item.title)}{" "}
                      <span className="sr-only">deliverables</span> →
                    </Link>
                    {deliverables.length > 0 && (
                      <ul className="mt-1 grid gap-1 text-xs text-slate-600">
                        {deliverables.map(({ document, definition }) => (
                          <li key={document.id}>
                            {decodeDisplayText(definition.name)}
                          </li>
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
  );
}
