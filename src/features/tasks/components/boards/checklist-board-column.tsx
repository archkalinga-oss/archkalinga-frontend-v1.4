"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import type { ReactNode } from "react";
import type { ChecklistColumnView } from "../../interfaces/board-views";
import { BoardColumn, BoardPlacementTarget } from "./board-drag-controls";

export function ChecklistBoardColumn({
  column,
  onReorder,
  children,
}: {
  column: ChecklistColumnView;
  onReorder: (targetColumnId: string) => void;
  children: ReactNode;
}) {
  return (
    <BoardColumn
      id={column.id}
      stage={column.stage}
      label={column.label}
      count={column.count}
      canReorder={column.canReorder}
      columnDrag={column.isDraggingColumn}
      dropState={column.dropState}
      emptyText={column.emptyText}
      actions={
        column.canManage && (
          <ActionMenu
            compact
            label="Column options"
            ariaLabel={decodeDisplayText(`Column options for ${column.label}`)}
          >
            <ActionMenuItem
              disabled={column.busy || !column.previousColumnId}
              onClick={() => {
                if (column.previousColumnId) onReorder(column.previousColumnId);
              }}
            >
              Move left
            </ActionMenuItem>
            <ActionMenuItem
              disabled={column.busy || !column.nextColumnId}
              onClick={() => {
                if (column.nextColumnId) onReorder(column.nextColumnId);
              }}
            >
              Move right
            </ActionMenuItem>
          </ActionMenu>
        )
      }
    >
      {children}
      <BoardPlacementTarget
        id={`place:end:${column.id}`}
        label={`Place at bottom of ${column.label}`}
        disabled={!column.canDropAtEnd}
      />
    </BoardColumn>
  );
}
