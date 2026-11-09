"use client";

import { useDraggable, useDroppable } from "@dnd-kit/react";
import { CalendarDays, GripVertical, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/shared/ui/tooltip";
import { AssigneeAvatars, PersonAvatar } from "../TaskPeopleAvatars";
import { cn } from "@/shared/lib/utils";

export const boardStages = [
  {
    id: "TODO",
    label: "To do",
    dot: "bg-slate-500",
    badge: "bg-slate-200/75 text-slate-800",
  },
  {
    id: "IN_PROGRESS",
    label: "In progress",
    dot: "bg-blue-600",
    badge: "bg-blue-100 text-blue-900",
  },
  {
    id: "IN_REVIEW",
    label: "In review",
    dot: "bg-violet-600",
    badge: "bg-violet-100 text-violet-900",
  },
  {
    id: "DONE",
    label: "Done",
    dot: "bg-emerald-600",
    badge: "bg-emerald-100 text-emerald-900",
  },
] as const;

export function boardStageLabel(stage: string) {
  return boardStages.find((entry) => entry.id === stage)?.label ?? stage;
}

export function BoardColumn({
  id,
  stage,
  label,
  children,
  count,
  dropState,
  emptyText,
  columnDrag = false,
  canReorder = false,
  actions,
}: {
  id: string;
  stage: string;
  label: string;
  children: ReactNode;
  count: number;
  dropState?: "allowed" | "blocked";
  emptyText: string;
  columnDrag?: boolean;
  canReorder?: boolean;
  actions?: ReactNode;
}) {
  const { ref, isDropTarget } = useDroppable({
    id,
    data: { label, kind: "column" },
    disabled: dropState === "blocked",
  });
  const {
    ref: columnRef,
    handleRef: columnHandleRef,
    isDragging: columnIsDragging,
  } = useDraggable({
    id: `column:${id}`,
    disabled: !canReorder,
    data: { kind: "column", columnId: id, title: label },
  });
  const appearance = boardStages.find((entry) => entry.id === stage);
  return (
    <section
      ref={(element) => {
        ref(element);
        columnRef(element);
      }}
      data-board-column={id}
      aria-label={label}
      className={cn(
        "flex min-h-72 min-w-0 flex-col rounded-xl border border-slate-200 bg-slate-50/90 transition-colors motion-reduce:transition-none",
        columnIsDragging && "opacity-50",
        dropState === "allowed" && "border-emerald-600 bg-emerald-50",
        dropState === "allowed" &&
          isDropTarget &&
          "bg-emerald-100 ring-2 ring-inset ring-emerald-700",
        dropState === "blocked" && "border-dashed",
      )}
    >
      <header className="flex min-h-12 shrink-0 items-center gap-2 border-b border-slate-200/80 px-3 py-2">
        <Button
          ref={columnHandleRef}
          variant="ghost"
          className={cn(
            "size-8 shrink-0 cursor-grab touch-none p-0 active:cursor-grabbing",
            !canReorder && "hidden",
          )}
          disabled={!canReorder}
          aria-label={`Reorder column ${label}`}
        >
          <GripVertical size={15} aria-hidden="true" />
        </Button>
        <h3
          className={cn(
            "flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold",
            appearance?.badge,
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-2 shrink-0 rounded-full", appearance?.dot)}
          />
          <span className="wrap-anywhere">{label}</span>
        </h3>
        {dropState === "allowed" && !columnDrag && (
          <span className="shrink-0 text-xs font-medium text-emerald-800">
            Drop here
          </span>
        )}
        <span
          aria-label={`${count} checklists`}
          className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-slate-700"
        >
          {count}
        </span>
        {actions}
      </header>
      <div className="max-h-[min(58dvh,42rem)] min-h-52 overflow-y-auto overscroll-y-contain p-2.5">
        {count ? (
          <div className="grid gap-2.5">{children}</div>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-600">
            {dropState === "allowed" ? "Drop card here" : emptyText}
          </p>
        )}
      </div>
    </section>
  );
}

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

export function BoardPlacementTarget({
  id,
  label,
  disabled,
}: {
  id: string;
  label: string;
  disabled: boolean;
}) {
  const { ref, isDropTarget } = useDroppable({
    id,
    disabled,
    data: { label, kind: "placement" },
  });
  if (disabled) return null;
  return (
    <div
      ref={ref}
      aria-label={label}
      className={cn(
        "h-5 rounded-md border border-dashed border-emerald-400 bg-emerald-50 transition-all",
        isDropTarget &&
          "h-10 border-emerald-700 bg-emerald-100 ring-2 ring-emerald-600",
      )}
    >
      <span className="sr-only">{label}</span>
    </div>
  );
}
