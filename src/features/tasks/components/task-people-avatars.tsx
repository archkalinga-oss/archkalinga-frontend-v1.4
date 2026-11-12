"use client";

import { cn } from "@/shared/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { UserRound } from "lucide-react";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
}

export function PersonAvatar({
  name,
  reviewer = false,
}: {
  name: string;
  reviewer?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span tabIndex={0} role="img" />}
        aria-label={name}
        className={cn(
          "relative grid size-6 shrink-0 place-items-center rounded-full border-2 border-white text-[9px] font-semibold hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-700",
          reviewer
            ? "bg-violet-100 text-violet-900"
            : "bg-emerald-100 text-emerald-900",
        )}
      >
        <span aria-hidden="true">{initials(name)}</span>
      </TooltipTrigger>
      <TooltipContent role="tooltip">{name}</TooltipContent>
    </Tooltip>
  );
}

export function AssigneeAvatars({
  assignees,
  assigneeCount = assignees.length,
}: {
  assignees: string[];
  assigneeCount?: number;
}) {
  const unnamed = Math.max(0, assigneeCount - assignees.length);
  return (
    <>
      {assignees.length || unnamed ? (
        <div
          className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]"
          aria-label="Assignee avatars"
        >
          <div className="flex w-max min-w-full items-center -space-x-1.5 px-0.5 py-0.5">
            {assignees.map((name, index) => (
              <PersonAvatar key={`${name}-${index}`} name={name} />
            ))}
            {unnamed > 0 && (
              <span
                className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-white bg-slate-100 text-[9px] font-semibold text-slate-700"
                title={`${unnamed} assigned without a visible name`}
                aria-label={`${unnamed} assigned without a visible name`}
                role="img"
              >
                +{unnamed}
              </span>
            )}
          </div>
        </div>
      ) : (
        <span className="flex min-h-7 items-center gap-1.5 text-xs text-slate-500">
          <UserRound size={13} aria-hidden="true" /> Unassigned
        </span>
      )}
    </>
  );
}
