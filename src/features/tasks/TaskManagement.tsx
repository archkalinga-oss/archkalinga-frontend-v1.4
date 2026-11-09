"use client";
import { Checkbox } from "@/shared/ui/checkbox";
import { SelectField } from "@/shared/ui/select-field";
import { userMessage } from "@/shared/lib/user-message";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Modal } from "@/shared/ui/dialog";
import { TaskSelect } from "./create-task/components/task-dependencies-fields";
import { TaskCreateDialog } from "./TaskCreateDialog";
import { loadAssignmentMembers } from "./taskThunks";
import {
  moveTask,
  changeTaskReportee,
  removeTaskReportee,
  deleteTask,
  reopenTask,
} from "./taskManagementThunks";
import type { Task } from "./taskTypes";
export function TaskManagement({
  task,
  projectId,
  onEditTask,
}: {
  task: Task;
  projectId: string;
  onEditTask: () => void;
}) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const state = useAppSelector((s) => s.tasks);
  const [action, setAction] = useState("");
  const [child, setChild] = useState(false);
  const [parent, setParent] = useState(task.parentTaskId ?? "");
  const [membership, setMembership] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const allowedItems = (state.taskChecklistIds[task.id] ?? [])
    .map((id) => state.checklists[id])
    .filter((item) =>
      item.capabilities.some((c) => c.action === "REOPEN" && c.allowed),
    );
  useEffect(() => {
    if (action === "reportee") {
      const pending = dispatch(loadAssignmentMembers(projectId));
      return () => pending.abort();
    }
  }, [dispatch, projectId, action]);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {task.capabilities?.canManage && (
          <ActionMenu label="Add work" variant="primary">
            <ActionMenuItem onClick={onEditTask}>Checklist item</ActionMenuItem>
            <ActionMenuItem onClick={() => setChild(true)}>
              Child task
            </ActionMenuItem>
          </ActionMenu>
        )}
        {(task.capabilities?.canManage || allowedItems.length > 0) && (
          <ActionMenu label="Task options" compact>
            {task.capabilities?.canManage && (
              <>
                <ActionMenuItem onClick={() => setAction("move")}>
                  Move task
                </ActionMenuItem>
                <ActionMenuItem onClick={() => setAction("reportee")}>
                  Change reportee
                </ActionMenuItem>
                {task.parentTaskId && (
                  <ActionMenuItem onClick={() => setAction("fallback")}>
                    Use parent reportee
                  </ActionMenuItem>
                )}
              </>
            )}
            {allowedItems.length > 0 && (
              <ActionMenuItem onClick={() => setAction("reopen")}>
                Reopen completed work
              </ActionMenuItem>
            )}
            {task.capabilities?.canManage && (
              <>
                <div className="my-1 border-t border-slate-100" />
                <ActionMenuItem danger onClick={() => setAction("delete")}>
                  Delete task
                </ActionMenuItem>
              </>
            )}
          </ActionMenu>
        )}
      </div>
      {child && (
        <TaskCreateDialog
          projectId={projectId}
          parentTaskId={task.id}
          onClose={() => setChild(false)}
        />
      )}
      <Modal
        open={!!action}
        onOpenChange={(open) => {
          if (!open && !state.saving) setAction("");
        }}
        title={
          {
            move: "Move task",
            reportee: "Change reportee",
            fallback: "Use parent reportee",
            delete: "Delete task",
            reopen: "Reopen completed work",
          }[action] ?? "Task action"
        }
      >
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!task.revision || state.saving) return;
            const form = new FormData(e.currentTarget);
            try {
              if (action === "move")
                await dispatch(
                  moveTask({
                    projectId,
                    id: task.id,
                    body: {
                      parentTaskId: parent || null,
                      rank: Number(form.get("rank")),
                      expectedRevision: task.revision,
                    },
                  }),
                ).unwrap();
              else if (action === "reportee")
                await dispatch(
                  changeTaskReportee({
                    projectId,
                    taskId: task.id,
                    body: {
                      membershipId: membership,
                      expectedRevision: task.revision,
                      idempotencyKey: retryKey({
                        action,
                        projectId,
                        taskId: task.id,
                        revision: task.revision,
                        fields: Object.fromEntries(form),
                        membership,
                        parent,
                        selected: selected.map((id) => ({
                          id,
                          revision: state.checklists[id].revision,
                        })),
                      }),
                    },
                  }),
                ).unwrap();
              else if (action === "fallback")
                await dispatch(
                  removeTaskReportee({
                    projectId,
                    id: task.id,
                    expectedRevision: task.revision,
                  }),
                ).unwrap();
              else if (action === "reopen")
                await dispatch(
                  reopenTask({
                    projectId,
                    id: task.id,
                    body: {
                      idempotencyKey: retryKey({
                        action,
                        projectId,
                        taskId: task.id,
                        revision: task.revision,
                        fields: Object.fromEntries(form),
                        membership,
                        parent,
                        selected: selected.map((id) => ({
                          id,
                          revision: state.checklists[id].revision,
                        })),
                      }),
                      items: selected.map((itemId) => ({
                        itemId,
                        expectedRevision: state.checklists[itemId].revision,
                      })),
                    },
                  }),
                ).unwrap();
              else if (action === "delete") {
                await dispatch(
                  deleteTask({
                    projectId,
                    id: task.id,
                    expectedRevision: task.revision,
                  }),
                ).unwrap();
                router.push(`/projects/${projectId}/tasks`);
              }
              setAction("");
            } catch {
              /* Preserve action values and show the slice error. */
            }
          }}
        >
          {action === "move" && (
            <>
              <TaskSelect
                required={false}
                projectId={projectId}
                value={parent}
                onChange={setParent}
                label="New parent task"
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() => setParent("")}
              >
                Move to project root
              </Button>
              <label className="grid gap-2 text-xs">
                Position
                <Input
                  required
                  type="number"
                  min="0"
                  name="rank"
                  defaultValue={task.rank ?? 0}
                />
              </label>
            </>
          )}
          {action === "reportee" && (
            <label className="grid gap-2 text-xs">
              New owning reportee
              <SelectField
                required
                value={membership}
                onValueChange={(next) => setMembership(next)}
                aria-label="Member"
                options={[
                  { value: "", label: "Choose member" },
                  ...(state.members?.items.map((member) => ({
                    value: member.membershipId,
                    label: member.displayName,
                  })) ?? []),
                ]}
              />
            </label>
          )}
          {action === "fallback" && (
            <p className="text-sm text-slate-500">
              This task will use its parent task’s reportee where eligible.
            </p>
          )}
          {action === "delete" && (
            <p className="text-sm text-slate-500">
              Delete this empty task? Tasks with checklists, child tasks,
              dependency links or recorded history cannot be deleted.
            </p>
          )}
          {action === "reopen" && (
            <>
              <p className="text-xs text-slate-500">
                Only the current reportee can reopen accepted executable work.
                Select the underlying checklist items.
              </p>
              {allowedItems.map((item) => (
                <label
                  className="flex items-center gap-2 text-xs"
                  key={item.id}
                >
                  <Checkbox
                    checked={selected.includes(item.id)}
                    onCheckedChange={(checked) =>
                      setSelected(
                        checked
                          ? [...selected, item.id]
                          : selected.filter((id) => id !== item.id),
                      )
                    }
                  />
                  {item.title}
                </label>
              ))}
            </>
          )}
          {state.error && (
            <p role="alert" className="text-red-700">
              {userMessage(
                state.error,
                "We couldn’t complete that just now. Please try again.",
              )}
            </p>
          )}
          <Button
            type="submit"
            disabled={state.saving || (action === "reopen" && !selected.length)}
          >
            {(
              {
                move: "Move task",
                reportee: "Change reportee",
                fallback: "Use parent reportee",
                reopen: "Reopen selected work",
                delete: "Delete task",
              } as Record<string, string>
            )[action] ?? "Save changes"}
          </Button>
        </form>
      </Modal>
    </>
  );
}
