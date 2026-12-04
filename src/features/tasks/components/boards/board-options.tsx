"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import { scrollToColumn } from "@/features/tasks/utils/boards/scroll-to-column";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import type { RefObject } from "react";
import type { BoardColumnModel } from "../../interfaces/board";

export function BoardOptions({
  canManage,
  busy,
  setAddingColumn,
  visibleColumns,
  grid,
}: {
  canManage: boolean;
  busy: boolean;
  setAddingColumn: (value: boolean) => void;
  visibleColumns: BoardColumnModel[];
  grid: RefObject<HTMLDivElement | null>;
}) {
  return (
    <ActionMenu label="Board options" compact>
      {canManage && (
        <ActionMenuItem disabled={busy} onClick={() => setAddingColumn(true)}>
          Add column
        </ActionMenuItem>
      )}
      {visibleColumns.length > 1 && (
        <>
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Go to column
          </p>
          {visibleColumns.map((column) => (
            <ActionMenuItem
              key={column.id}
              onClick={() => {
                const board = grid.current;
                const element = Array.from(board?.children ?? []).find(
                  (child): child is HTMLElement =>
                    child instanceof HTMLElement &&
                    child.dataset.boardColumn === column.id,
                );
                if (board && element)
                  scrollToColumn(
                    board,
                    element,
                    window.matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  );
              }}
            >
              {normalizeText(column.label)}
            </ActionMenuItem>
          ))}
        </>
      )}
      <p className="mt-1 max-w-60 border-t border-slate-100 px-3 pt-2 pb-1 text-xs leading-relaxed text-slate-500">
        Drag empty space or Shift + scroll to pan the board. Use a card’s grip
        to move it.
      </p>
    </ActionMenu>
  );
}
