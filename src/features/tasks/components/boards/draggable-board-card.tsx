"use client";
import {
  AssigneeAvatars,
  PersonAvatar,
} from "@/features/tasks/components/task-people-avatars";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { useDraggable } from "@dnd-kit/react";
import { CalendarDays, GripVertical, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

function CardPeople({
  reportee,
  assignees,
  assigneeCount,
}: {
  reportee?: string;
  assignees: string[];
  assigneeCount: number;
}) {
  return (
    <TooltipProvider delay={200}>
      <dl className="m-0 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <div>
          <dt className="text-[10px] font-semibold text-slate-600">Reportee</dt>
          <dd className="m-0 mt-1 flex min-h-7 items-center">
            {reportee ? (
              <PersonAvatar name={reportee} reviewer />
            ) : (
              <span
                className="grid size-6 place-items-center rounded-full bg-slate-100 text-slate-500"
                title="Reportee name unavailable"
                aria-label="Reportee name unavailable"
                role="img"
              >
                <ShieldCheck size={13} aria-hidden="true" />
              </span>
            )}
          </dd>
        </div>
        <div className="min-w-0 border-l border-slate-100 pl-3">
          <dt className="text-[10px] font-semibold text-slate-600">
            Assignees
          </dt>
          <dd className="m-0 mt-1 min-w-0">
            <AssigneeAvatars
              assignees={assignees}
              assigneeCount={assigneeCount}
            />
          </dd>
        </div>
      </dl>
    </TooltipProvider>
  );
}

export function DraggableBoardCard({
  id,
  title,
  taskTitle,
  handoff,
  description,
  reportee,
  assignees,
  assigneeCount,
  endDate,
  done,
  onOpenTask,
  actions,
  onOpen,
  disabled,
}: {
  id: string;
  title: string;
  taskTitle: string;
  handoff?: string;
  description?: string;
  reportee?: string;
  assignees: string[];
  assigneeCount: number;
  endDate?: string | null;
  done: boolean;
  onOpenTask: () => void;
  actions: ReactNode;
  onOpen: () => void;
  disabled: boolean;
}) {
  const { ref, handleRef, isDragging } = useDraggable({
    id,
    disabled,
    data: { title },
  });
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const date = endDate?.slice(0, 10);
  const overdue = !done && Boolean(date && date < today);
  const dueToday = !done && date === today;

  return (
    <article
      ref={ref}
      className="min-w-0 cursor-auto rounded-lg border border-slate-200 bg-white p-3 shadow-xs transition-colors hover:border-slate-400 data-dragging:opacity-60 motion-reduce:transition-none"
      data-dragging={isDragging || undefined}
    >
      <div className="flex items-start gap-0.5">
        <TooltipProvider delay={250}>
          <Tooltip>
            <TooltipTrigger
              render={<Button variant="unstyled" />}
              data-board-card-title={id}
              className="min-h-9 min-w-0 flex-1 justify-start border-0 bg-transparent p-0 text-left text-sm font-semibold text-slate-900 hover:bg-transparent hover:text-emerald-800 hover:underline"
              onClick={() => {
                if (!isDragging) onOpen();
              }}
            >
              <span className="wrap-anywhere">{title}</span>
            </TooltipTrigger>
            <TooltipContent role="tooltip" className="wrap-anywhere">
              Checklist: {title}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Button
          variant="ghost"
          className={cn(
            "size-9 shrink-0 cursor-grab touch-none p-0 active:cursor-grabbing",
            disabled && "invisible",
          )}
          ref={handleRef}
          disabled={disabled}
          tabIndex={disabled ? -1 : undefined}
          aria-label={`Drag ${title}`}
        >
          <GripVertical size={17} aria-hidden="true" />
        </Button>
        {actions}
      </div>
      <Button
        variant="unstyled"
        className="inline-flex max-w-full items-center gap-1 justify-start border-0 bg-slate-100 px-2 py-1 text-left text-xs text-slate-700 hover:bg-slate-200"
        onClick={() => {
          if (!isDragging) onOpenTask();
        }}
        aria-label={`Open parent task: ${taskTitle}`}
        title={`Task: ${taskTitle}`}
      >
        <span className="shrink-0 font-medium text-slate-500">Task:</span>
        <span className="min-w-0 truncate">{taskTitle}</span>
      </Button>
      {description?.trim() && (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {description.trim()}
        </p>
      )}
      <div className="mt-3 grid gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
        {handoff && (
          <p className="m-0 text-[11px] font-medium text-slate-600">
            {handoff}
          </p>
        )}
        <CardPeople
          reportee={reportee}
          assignees={assignees}
          assigneeCount={assigneeCount}
        />
        {date && (
          <time
            className={cn(
              "flex items-center gap-1.5",
              overdue && "font-medium text-rose-800",
              dueToday && "font-medium text-amber-800",
            )}
            dateTime={date}
          >
            <CalendarDays size={14} aria-hidden="true" />
            {overdue ? "Overdue · " : dueToday ? "Due today · " : ""}
            {dateFormatter.format(new Date(`${date}T12:00:00`))}
          </time>
        )}
      </div>
    </article>
  );
}
