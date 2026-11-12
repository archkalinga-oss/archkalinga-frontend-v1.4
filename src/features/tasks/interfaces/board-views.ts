import type { BoardColumnModel, BoardDestination } from "./board";
import type { ChecklistItem } from "./task-types";
export type ChecklistCardView = {
  item: ChecklistItem;
  taskTitle: string;
  reporteeName: string | undefined;
  assigneeNames: string[];
  assigneeCount: number;
  destinations: BoardDestination[];
  canPlace: boolean;
  canDropBefore: boolean;
  disabled: boolean;
  busy: boolean;
  isFirst: boolean;
  isLast: boolean;
};
export type ChecklistColumnView = BoardColumnModel & {
  count: number;
  canReorder: boolean;
  canManage: boolean;
  busy: boolean;
  isDraggingColumn: boolean;
  dropState: "allowed" | "blocked" | undefined;
  emptyText: string;
  canDropAtEnd: boolean;
  previousColumnId?: string;
  nextColumnId?: string;
};

export type CardReorderDirection = "up" | "down" | "top" | "bottom";
