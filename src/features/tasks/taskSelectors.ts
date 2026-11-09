import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/store";
export const selectVisibleTasks = createSelector(
  [(s: RootState) => s.tasks.tree.ids, (s: RootState) => s.tasks.entities],
  (ids, entities) => ids.map((id) => entities[id]).filter(Boolean),
);
export const selectBoardItems = createSelector(
  [(s: RootState) => s.tasks.board.ids, (s: RootState) => s.tasks.checklists],
  (ids, entities) =>
    ids
      .map((id) => entities[id])
      .filter((i) => i && !i.linkedChildTaskId && !i.deletedAt),
);
