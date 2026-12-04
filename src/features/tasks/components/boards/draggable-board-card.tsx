"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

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
import {
  CalendarDays,
  GripVertical,
  ShieldCheck,
  CornerUpLeft,
} from "lucide-react";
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
      <dl className="board-card-people">
        <div className="min-w-0">
          <dt>Assignees</dt>
          <dd className="m-0 mt-1 min-h-7">
            <AssigneeAvatars
              assignees={assignees}
              assigneeCount={assigneeCount}
            />
          </dd>
        </div>
        <div className="min-w-0">
          <dt>Reportee</dt>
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
  stage,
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
  stage?: string | null;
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
      className="board-card"
      data-stage={stage}
      data-dragging={isDragging || undefined}
    >
      <div className="board-card-toolbar">
        <Button
          variant="unstyled"
          className="board-card-parent"
          onClick={() => {
            if (!isDragging) onOpenTask();
          }}
          aria-label={decodeDisplayText(`Open parent task: ${taskTitle}`)}
          title={decodeDisplayText(`Task: ${taskTitle}`)}
        >
          <CornerUpLeft size={12} className="shrink-0" aria-hidden="true" />
          <span className="sr-only">Task:</span>
          <span className="min-w-0 truncate">
            {decodeDisplayText(taskTitle)}
          </span>
        </Button>
        <div className="board-card-controls">
          <Button
            variant="ghost"
            className={cn(
              "size-9 shrink-0 cursor-grab touch-none p-0 active:cursor-grabbing",
              disabled && "invisible",
            )}
            ref={handleRef}
            disabled={disabled}
            tabIndex={disabled ? -1 : undefined}
            aria-label={decodeDisplayText(`Drag ${title}`)}
          >
            <GripVertical size={17} aria-hidden="true" />
          </Button>
          {actions}
        </div>
      </div>
      <TooltipProvider delay={250}>
        <Tooltip>
          <TooltipTrigger
            render={<Button variant="unstyled" />}
            data-board-card-title={id}
            className="board-card-title"
            onClick={() => {
              if (!isDragging) onOpen();
            }}
          >
            <span className="wrap-anywhere">{decodeDisplayText(title)}</span>
          </TooltipTrigger>
          <TooltipContent role="tooltip" className="wrap-anywhere">
            Checklist: {decodeDisplayText(title)}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {description?.trim() && (
        <p className="board-card-description">
          {decodeDisplayText(description.trim())}
        </p>
      )}
      <div className="board-card-footer">
        {handoff && (
          <p className="board-card-handoff">{decodeDisplayText(handoff)}</p>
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
