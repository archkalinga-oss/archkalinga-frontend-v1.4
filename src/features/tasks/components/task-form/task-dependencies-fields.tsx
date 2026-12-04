"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import type { DependencyDraft } from "../../schemas/dependency.schema";

import { TaskDependencySummary } from "../task-detail/task-dependency-summary";

import { Button } from "@/shared/ui/button";

import type { TaskBundleInput } from "../../api/task-bundle-api";
import { relationshipLabels } from "../dependencies/dependency-fields";
type Dependency = TaskBundleInput["dependencies"][number];
export function TaskDependenciesFields({
  projectId,
  taskTitle,
  items,
  dependencies,
  taskDependencies,
  onChange,
  onTaskChange,
  onEdit,
}: {
  projectId: string;
  taskTitle: string;
  items: TaskBundleInput["checklists"];
  dependencies: Dependency[];
  taskDependencies: TaskBundleInput["taskDependencies"];
  onChange: (value: Dependency[]) => void;
  onTaskChange: (value: TaskBundleInput["taskDependencies"]) => void;
  onEdit: (value: DependencyDraft) => void;
}) {
  const name = (id: string) =>
    items.find((item) => item.localId === id)?.title ?? "Removed checklist";
  return (
    <section className="stack grid gap-4 min-w-0 *:min-w-0">
      <div className="package-section-heading flex items-center justify-between gap-3 pb-4 border-b border-b-[#e4e7ec] [&_h3]:m-0 [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:mt-1.5 [&_p]:text-[13px] [@media(max-width:600px)]:flex-wrap">
        <div>
          <h3>
            Dependencies{" "}
            <span className="package-count inline-flex items-center rounded-md bg-[#f1f5fa] bg-none text-[#52647c] pt-0.75 pr-2 pb-0.75 pl-2 text-[12px] font-medium ml-1.5">
              {dependencies.length + taskDependencies.length}
            </span>
          </h3>
          <p className="muted text-[var(--muted)]">
            Connect work that needs to happen in a particular order.
          </p>
        </div>
      </div>
      {!dependencies.length && !taskDependencies.length && (
        <p className="muted text-[var(--muted)]">
          No dependencies added. You can continue without any.
        </p>
      )}
      {dependencies.map((value, index) => (
        <div
          className="package-card border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
          key={index}
        >
          <div className="package-item-heading flex items-center justify-between gap-3 [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:[&_>_.package-badge]:hidden">
            <div className="package-item-copy [&_p]:mr-0 [&_p]:mb-0 [&_p]:ml-0 [&_p]:text-[#687386] [&_p]:text-[12px] [&_p]:mt-1 [&_p]:wrap-anywhere min-w-0 flex-1 [&_strong]:block [&_strong]:wrap-anywhere [&_strong]:text-[14px] [&_.package-description]:[-webkit-line-clamp:1]">
              <strong>
                {decodeDisplayText(name(value.predecessor))} →{" "}
                {decodeDisplayText(name(value.successor))}
              </strong>
              <p>
                {decodeDisplayText(relationshipLabels[value.type])} ·{" "}
                {value.lagDays} days lag
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onEdit({ kind: "checklist", index, value })}
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-label={decodeDisplayText(
                `Remove checklist dependency ${index + 1}`,
              )}
              onClick={() =>
                onChange(dependencies.filter((_, i) => i !== index))
              }
            >
              Remove
            </Button>
          </div>
        </div>
      ))}
      {taskDependencies.map((value, index) => (
        <div
          className="package-card border border-solid border-[#e1e6ee] rounded-[10px] pt-3.5 pr-4 pb-3.5 pl-4 bg-[#fff] bg-none [&_>_.actions]:mt-2 [&_>_.actions]:justify-end"
          key={index}
        >
          <div className="package-item-heading flex items-center justify-between gap-3 [@media(max-width:600px)]:flex-wrap [@media(max-width:600px)]:[&_>_.package-badge]:hidden">
            <TaskDependencySummary
              projectId={projectId}
              taskTitle={taskTitle}
              dependency={value}
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => onEdit({ kind: "task", index, value })}
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              aria-label={decodeDisplayText(
                `Remove task dependency ${index + 1}`,
              )}
              onClick={() =>
                onTaskChange(taskDependencies.filter((_, i) => i !== index))
              }
            >
              Remove
            </Button>
          </div>
        </div>
      ))}
      <div className="actions flex gap-2 items-center flex-wrap [@media(max-width:600px)]:gap-1.5">
        <Button
          type="button"
          variant="secondary"
          disabled={items.length < 2 || dependencies.length >= 1000}
          onClick={() =>
            onEdit({
              kind: "checklist",
              value: { predecessor: "", successor: "", type: "FS", lagDays: 0 },
            })
          }
        >
          Add checklist dependency
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={taskDependencies.length >= 100}
          onClick={() =>
            onEdit({
              kind: "task",
              value: { predecessorTaskId: "", type: "FS", lagDays: 0 },
            })
          }
        >
          Add task dependency
        </Button>
      </div>
      {items.length < 2 && (
        <small className="muted text-[var(--muted)]">
          Add two checklist items to connect them.
        </small>
      )}
    </section>
  );
}
