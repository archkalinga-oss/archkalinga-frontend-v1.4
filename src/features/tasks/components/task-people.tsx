"use client";

import { useAssignmentMembers } from "@/features/tasks/hooks/assignments/use-assignment-members";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import type { TaskSummary } from "../interfaces/task-types";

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
    directory.data?.find((member) => member.membershipId === id)?.displayName ??
    (directory.isPending ? "Loading member…" : "Unavailable member");
  const assigneeIds = task.assigneeMembershipIds ?? [];
  const assignees = task.assigneeMembershipIds
    ? assigneeIds.map(name)
    : (task.assignees ?? []).map(({ displayName }) => displayName);
  const reportee = task.reporteeMembershipId
    ? name(task.reporteeMembershipId)
    : task.reportee?.displayName;

  if (compact)
    return (
      <TooltipProvider delay={200}>
        <dl className="work-people m-0 flex flex-wrap items-center gap-x-6 gap-y-3">
          {[
            { label: "Assignees", names: assignees },
            { label: "Reportee", names: reportee ? [reportee] : [] },
          ].map(({ label, names }) => (
            <div key={label} className="flex min-w-0 items-center gap-2.5">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd
                className="m-0 flex max-w-44 items-center -space-x-2 overflow-x-auto py-1 pl-0.5"
                aria-label={names.join(", ") || "Unassigned"}
              >
                {names.length ? (
                  names.map((person, index) => (
                    <Tooltip key={`${person}-${index}`}>
                      <TooltipTrigger
                        render={
                          <Avatar
                            role="img"
                            aria-label={person}
                            tabIndex={0}
                            className="size-8 border-2 border-white ring-1 ring-slate-200/60 focus-visible:outline-2 focus-visible:outline-emerald-700"
                          />
                        }
                      >
                        <AvatarFallback
                          className={
                            label === "Reportee"
                              ? "bg-violet-100 text-violet-800"
                              : undefined
                          }
                        >
                          {person
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join("")
                            .toUpperCase()}
                        </AvatarFallback>
                      </TooltipTrigger>
                      <TooltipContent>{person}</TooltipContent>
                    </Tooltip>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Unassigned</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </TooltipProvider>
    );

  return (
    <div className="grid gap-3">
      <dl className="m-0 grid gap-3 sm:grid-cols-2">
        {[
          {
            label: "Assignees",
            names: assignees,
            empty: "Unassigned",
            color: "bg-emerald-100 text-emerald-900",
          },
          {
            label: "Reportee",
            names: reportee ? [reportee] : [],
            empty: "No reportee assigned",
            color: "bg-violet-100 text-violet-900",
          },
        ].map(({ label, names, empty, color }) => (
          <div
            key={label}
            className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
          >
            <dt className="text-xs font-semibold text-slate-700">{label}</dt>
            <dd className="m-0 mt-2">
              {names.length ? (
                <ul className="grid gap-2">
                  {names.map((person, index) => (
                    <li
                      key={`${person}-${index}`}
                      className="flex items-center gap-2 text-sm text-slate-900"
                    >
                      <span
                        aria-hidden="true"
                        className={`grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${color}`}
                      >
                        {person
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => Array.from(part)[0])
                          .join("")
                          .toUpperCase()}
                      </span>
                      <span className="min-w-0 wrap-anywhere">{person}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-sm text-slate-600">{empty}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {directory.isError && (
        <p role="alert" className="text-xs text-red-700">
          The member directory could not load.
        </p>
      )}
    </div>
  );
}
