import { isBranchedSource } from "../utils/branched-source";
import type { RootState } from "@/store/store";
import { createSelector } from "@reduxjs/toolkit";
export const selectVisibleTasks = createSelector(
  [(s: RootState) => s.tasks.tree.ids, (s: RootState) => s.tasks.entities],
  (ids, entities) => ids.map((id) => entities[id]).filter(Boolean),
);
export const selectBoardItems = createSelector(
  [(s: RootState) => s.tasks.board.ids, (s: RootState) => s.tasks.checklists],
  (ids, entities) =>
    ids
      .map((id) => entities[id])
      .filter((i) => i && !isBranchedSource(i) && !i.deletedAt),
);

export const selectTaskChecklists = createSelector(
  [
    (state: RootState) => state.tasks.taskChecklistIds,
    (state: RootState) => state.tasks.checklists,
    (_state: RootState, taskId: string) => taskId,
  ],
  (taskChecklistIds, checklists, taskId) =>
    (taskChecklistIds[taskId] ?? [])
      .map((id) => checklists[id])
      .filter(Boolean),
);
