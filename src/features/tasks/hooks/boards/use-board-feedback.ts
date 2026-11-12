"use client";
import {
  useEffect,
  type Dispatch,
  type MutableRefObject,
  type RefObject,
  type SetStateAction,
} from "react";
import type { BoardFeedback } from "../../interfaces/board";
import { scrollToColumn } from "../../utils/boards/scroll-to-column";
export function useBoardFeedback(
  feedback: BoardFeedback | undefined,
  movingId: string | undefined,
  restoreCardFocusRef: MutableRefObject<string | undefined>,
  grid: RefObject<HTMLDivElement | null>,
  setFeedback: Dispatch<SetStateAction<BoardFeedback | undefined>>,
) {
  useEffect(() => {
    if (!feedback || feedback.error || movingId) return;
    const cardId = restoreCardFocusRef.current;
    restoreCardFocusRef.current = undefined;
    if (cardId && document.activeElement === document.body) {
      const title = grid.current?.querySelector<HTMLElement>(
        `[data-board-card-title="${CSS.escape(cardId)}"]`,
      );
      (title ?? grid.current)?.focus({ preventScroll: true });
      const column = title?.closest<HTMLElement>("[data-board-column]");
      const board = grid.current;
      if (board && column && board.scrollWidth > board.clientWidth)
        scrollToColumn(board, column);
    }
    const timer = window.setTimeout(() => setFeedback(undefined), 3500);
    return () => window.clearTimeout(timer);
  }, [feedback, movingId, restoreCardFocusRef, grid, setFeedback]);
}
