"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { useDraggable, useDroppable } from "@dnd-kit/react";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

import { boardStages } from "../../constants/board-stages";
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
      aria-label={decodeDisplayText(label)}
      className={cn(
        "checklist-board-column flex min-h-72 min-w-0 flex-col rounded-xl border border-slate-200 bg-slate-50/90 transition-colors motion-reduce:transition-none",
        columnIsDragging && "opacity-50",
        dropState === "allowed" && "border-emerald-600 bg-emerald-50",
        dropState === "allowed" &&
          isDropTarget &&
          "bg-emerald-100 ring-2 ring-inset ring-emerald-700",
        dropState === "blocked" && "border-dashed",
      )}
    >
      <header className="checklist-board-column-heading flex min-h-12 shrink-0 items-center gap-2 border-b border-slate-200/80 px-3 py-2">
        <Button
          ref={columnHandleRef}
          variant="ghost"
          className={cn(
            "size-8 shrink-0 cursor-grab touch-none p-0 active:cursor-grabbing",
            !canReorder && "hidden",
          )}
          disabled={!canReorder}
          aria-label={decodeDisplayText(`Reorder column ${label}`)}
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
          <span className="wrap-anywhere">{normalizeText(label)}</span>
        </h3>
        {dropState === "allowed" && !columnDrag && (
          <span className="shrink-0 text-xs font-medium text-emerald-800">
            Drop here
          </span>
        )}
        <span
          aria-label={decodeDisplayText(`${count} checklists`)}
          className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-slate-700"
        >
          {count}
        </span>
        {actions}
      </header>
      <div className="checklist-board-column-body max-h-[min(58dvh,42rem)] min-h-52 overflow-y-auto overscroll-y-contain p-2.5">
        {count ? (
          <div className="grid gap-2.5">{children}</div>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-600">
            {decodeDisplayText(
              dropState === "allowed" ? "Drop card here" : emptyText,
            )}
          </p>
        )}
      </div>
    </section>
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
      aria-label={decodeDisplayText(label)}
      className={cn(
        "h-5 rounded-md border border-dashed border-emerald-400 bg-emerald-50 transition-all",
        isDropTarget &&
          "h-10 border-emerald-700 bg-emerald-100 ring-2 ring-emerald-600",
      )}
    >
      <span className="sr-only">{normalizeText(label)}</span>
    </div>
  );
}
