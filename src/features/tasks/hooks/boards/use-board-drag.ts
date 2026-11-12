"use client";
import type { ChecklistItem } from "@/features/tasks/interfaces/task-types";
import {
  Accessibility,
  Feedback as DragFeedback,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { useState } from "react";

import type {
  BoardColumnModel,
  BoardDestination,
} from "../../interfaces/board";
const boardAccessibility = Accessibility.configure({
  screenReaderInstructions: {
    draggable:
      "Press Space to pick up a checklist. Use the arrow keys to move it, Space to drop it, or Escape to cancel.",
  },
  announcements: {
    dragstart: ({ operation }: DragStartEvent) =>
      `Picked up ${operation.source?.data.title ?? "checklist"}.`,
    dragover: ({ operation }: DragOverEvent) =>
      operation.target
        ? `Over ${operation.target.data.label ?? "destination"}.`
        : "No available drop target.",
    dragend: ({ operation, canceled }: DragEndEvent) => {
      if (canceled) return "Move cancelled.";
      return operation.target
        ? `Dropped in ${operation.target.data.label ?? "destination"}.`
        : "Checklist returned to its column.";
    },
  },
});

const boardDragFeedback = DragFeedback.configure({ dropAnimation: null });

const configureBoardPlugins: NonNullable<
  import("react").ComponentProps<typeof DragDropProvider>["plugins"]
> = (defaults) =>
  defaults.map((plugin) =>
    plugin === Accessibility
      ? boardAccessibility
      : plugin === DragFeedback
        ? boardDragFeedback
        : plugin,
  );
export function useBoardDrag({
  rows,
  columns,
  columnFor,
  destinations,
  reorderColumn,
  placeCard,
  move,
}: {
  rows: ChecklistItem[];
  columns: BoardColumnModel[];
  columnFor: (item: ChecklistItem) => string;
  destinations: (item: ChecklistItem) => BoardDestination[];
  reorderColumn: (source: string, target: string) => Promise<void>;
  placeCard: (item: ChecklistItem, before: string | null) => Promise<void>;
  move: (item: ChecklistItem, destination: BoardDestination) => Promise<void>;
}) {
  const [draggedId, setDraggedId] = useState<string>();
  const [draggingColumn, setDraggingColumn] = useState<string>();
  const onDragStart = (event: DragStartEvent) => {
    if (event.operation.source?.data.kind === "column")
      setDraggingColumn(String(event.operation.source.data.columnId));
    else setDraggedId(String(event.operation.source?.id ?? ""));
  };
  const onDragEnd = (event: DragEndEvent) => {
    setDraggedId(undefined);
    setDraggingColumn(undefined);
    if (event.canceled) return;
    if (event.operation.source?.data.kind === "column") {
      const targetId = String(event.operation.target?.id ?? "");
      if (columns.some((c) => c.id === targetId))
        void reorderColumn(
          String(event.operation.source.data.columnId),
          targetId,
        );
      return;
    }
    const source = rows.find(({ id }) => id === event.operation.source?.id);
    if (!source) return;
    const targetId = String(event.operation.target?.id ?? "");
    if (targetId.startsWith("place:")) {
      const beforeId = targetId.startsWith("place:end:")
        ? "end"
        : targetId.slice(6);
      const before = rows.find((row) => row.id === beforeId);
      if (
        source.capabilities.some((c) => c.action === "PLACE" && c.allowed) &&
        (beforeId === "end" ||
          (before &&
            before.id !== source.id &&
            columnFor(before) === columnFor(source)))
      )
        void placeCard(source, beforeId === "end" ? null : beforeId);
      return;
    }
    const target = destinations(source).find(
      ({ id }) => id === event.operation.target?.id,
    );
    if (target) void move(source, target);
  };
  return {
    draggedId,
    draggingColumn,
    onDragStart,
    onDragEnd,
    plugins: configureBoardPlugins,
  };
}
