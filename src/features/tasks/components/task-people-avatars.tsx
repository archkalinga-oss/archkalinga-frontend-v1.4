"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { cn } from "@/shared/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
  PopoverDescription,
  PopoverClose,
} from "@/shared/ui/popover";
import { UserRound, X } from "lucide-react";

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
        aria-label={decodeDisplayText(name)}
        className={cn(
          "relative grid size-6 shrink-0 place-items-center rounded-full border-2 border-white text-[9px] font-semibold hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-700",
          reviewer
            ? "bg-violet-100 text-violet-900"
            : "bg-emerald-100 text-emerald-900",
        )}
      >
        <span aria-hidden="true">{initials(name)}</span>
      </TooltipTrigger>
      <TooltipContent role="tooltip">{decodeDisplayText(name)}</TooltipContent>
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
  const visible = assignees.slice(0, 4);
  const unnamed = Math.max(0, assigneeCount - assignees.length);
  const remaining = assignees.slice(visible.length);
  const overflow = remaining.length + unnamed;
  const total = Math.max(assignees.length, assigneeCount);
  return (
    <>
      {assignees.length || unnamed ? (
        <div
          className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]"
          aria-label="Assignee avatars"
        >
          <div className="flex w-max min-w-full items-center -space-x-1.5 px-0.5 py-0.5">
            {visible.map((name, index) => (
              <PersonAvatar key={`${name}-${index}`} name={name} />
            ))}
            {overflow > 0 && (
              <Popover>
                <PopoverTrigger
                  type="button"
                  className="relative z-10 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-white bg-slate-100 p-0 text-[9px] font-semibold text-slate-700 hover:bg-emerald-100 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 max-sm:size-11 max-sm:text-xs"
                  aria-label={decodeDisplayText(`View all ${total} assignees`)}
                >
                  +{overflow}
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={8}
                  className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border-[#dfe6df] p-0 shadow-lg"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
                    <div>
                      <PopoverTitle className="m-0 text-sm font-semibold text-slate-800">
                        Assignees
                      </PopoverTitle>
                      <PopoverDescription className="mt-1 text-xs text-slate-500">
                        {total} assigned to this task
                      </PopoverDescription>
                    </div>
                    <PopoverClose
                      aria-label="Close assignees"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border-0 bg-transparent p-0 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700 max-sm:size-11"
                    >
                      <X size={16} aria-hidden="true" />
                    </PopoverClose>
                  </div>
                  <ul
                    aria-label="All assignees"
                    className="m-0 grid max-h-[min(20rem,50dvh)] list-none gap-1 overflow-y-auto overscroll-contain p-2"
                  >
                    {assignees.map((name, index) => (
                      <li
                        key={`${name}-${index}`}
                        className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 text-sm text-slate-700"
                      >
                        <span
                          aria-hidden="true"
                          className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-900"
                        >
                          {initials(name)}
                        </span>
                        <span className="min-w-0 wrap-anywhere">
                          {decodeDisplayText(name)}
                        </span>
                      </li>
                    ))}
                    {unnamed > 0 && (
                      <li className="px-2 py-3 text-xs leading-relaxed text-slate-500">
                        {unnamed} additional{" "}
                        {unnamed === 1 ? "assignee" : "assignees"} · names
                        unavailable
                      </li>
                    )}
                  </ul>
                </PopoverContent>
              </Popover>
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
