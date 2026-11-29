"use client";

import { useAssignmentMembers } from "@/features/tasks/hooks/assignments/use-assignment-members";
import { TooltipProvider } from "@/shared/ui/tooltip";
import type { TaskSummary } from "../interfaces/task-types";
import { AssigneeAvatars, PersonAvatar } from "./task-people-avatars";

export function TaskPeople({
  task,
  projectId,
  compact = false,
}: {
  task: TaskSummary;
  projectId: string;
  compact?: boolean;
}) {
  const directory = useAssignmentMembers(projectId);
  const name = (id: string) =>
    directory.data?.find((member) => member.membershipId === id)?.displayName;
  const assigneeIds = task.assigneeMembershipIds;
  const assignees = assigneeIds
    ? assigneeIds.flatMap((id) => {
        const displayName = name(id);
        return displayName ? [displayName] : [];
      })
    : (task.assignees ?? [])
        .filter((person) => task.assigneeUserIds?.includes(person.id) ?? true)
        .map(({ displayName }) => displayName);
  const reportee =
    (task.reporteeMembershipId ? name(task.reporteeMembershipId) : undefined) ??
    task.reportee?.displayName;

  return (
    <TooltipProvider delay={200}>
      <div className={compact ? "min-w-0" : "grid gap-3"}>
        <dl
          className={
            compact
              ? "work-people m-0 flex flex-wrap items-center gap-x-6 gap-y-3"
              : "m-0 grid gap-3 sm:grid-cols-2"
          }
        >
          <div
            className={
              compact
                ? "flex min-w-0 items-center gap-2.5"
                : "min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            }
          >
            <dt className="text-xs text-slate-500">Assignees</dt>
            <dd className={compact ? "m-0 max-w-44 py-1" : "m-0 mt-2"}>
              <AssigneeAvatars
                assignees={assignees}
                assigneeCount={assigneeIds?.length ?? assignees.length}
              />
            </dd>
          </div>
          <div
            className={
              compact
                ? "flex min-w-0 items-center gap-2.5"
                : "min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            }
          >
            <dt className="text-xs text-slate-500">Reportee</dt>
            <dd className={compact ? "m-0 py-1" : "m-0 mt-2"}>
              {reportee ? (
                <PersonAvatar name={reportee} reviewer />
              ) : (
                <span className="text-xs text-slate-500">
                  {directory.isPending && task.reporteeMembershipId
                    ? "Loading…"
                    : "Unassigned"}
                </span>
              )}
            </dd>
          </div>
        </dl>
        {directory.isError && (
          <p role="alert" className="text-xs text-red-700">
            The member directory could not load.
          </p>
        )}
      </div>
    </TooltipProvider>
  );
}
