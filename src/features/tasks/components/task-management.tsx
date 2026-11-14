"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Checkbox } from "@/shared/ui/checkbox";
import { SelectField } from "@/shared/ui/select-field";

import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { useTaskManagement } from "../hooks/use-task-management";
import type { TaskSummary } from "../interfaces/task-types";
import { TaskSelect } from "./dependencies/dependency-fields";
import { TaskCreateDialog } from "./task-create-dialog";
type TaskManagementProps = {
  task: TaskSummary;
  projectId: string;
  onEditTask: () => void;
};
export function TaskManagement(props: TaskManagementProps) {
  return (
    <TaskManagementSession
      key={`${props.projectId}:${props.task.id}`}
      {...props}
    />
  );
}
function TaskManagementSession({
  task,
  projectId,
  onEditTask,
}: TaskManagementProps) {
  const {
    state,
    action,
    setAction,
    child,
    setChild,
    parent,
    setParent,
    membership,
    setMembership,
    selected,
    setSelected,
    allowedItems,
    submit,
  } = useTaskManagement(task, projectId);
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
        <form className="grid gap-4" onSubmit={submit}>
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
              <label className="grid gap-2 text-sm">
                Reason for reopening
                <Textarea name="reason" required maxLength={10000} />
              </label>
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
