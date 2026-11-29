import { isBranchedSource } from "../branched-source";
import type {
  BoardColumnModel,
  BoardDestination,
} from "../../interfaces/board";
import type {
  ChecklistCardView,
  ChecklistColumnView,
} from "../../interfaces/board-views";
import type { ChecklistItem, TaskSummary } from "../../interfaces/task-types";
export function buildChecklistCardView({
  item,
  task,
  cards,
  dragged,
  columnId,
  visibleColumns,
  destinations,
  busy,
  columnFor,
}: {
  item: ChecklistItem;
  task: TaskSummary | undefined;
  cards: ChecklistItem[];
  dragged?: ChecklistItem;
  columnId: string;
  visibleColumns: BoardColumnModel[];
  destinations: BoardDestination[];
  busy: boolean;
  columnFor: (item: ChecklistItem) => string;
}): ChecklistCardView {
  const isSource = isBranchedSource(item);
  const canPlace =
    !isSource &&
    item.capabilities.some(
      (capability) => capability.action === "PLACE" && capability.allowed,
    );
  return {
    item,
    taskTitle: task?.title ?? "Task",
    reporteeName:
      task?.reportee &&
      (!task.reporteeUserId || task.reportee.id === task.reporteeUserId)
        ? task.reportee.displayName
        : task?.assignees?.find((person) => person.id === task.reporteeUserId)
            ?.displayName,
    assigneeNames: (task?.assignees ?? [])
      .filter((person) => task?.assigneeUserIds?.includes(person.id) ?? true)
      .map((person) => person.displayName),
    assigneeCount:
      task?.assigneeMembershipIds?.length ?? task?.assignees?.length ?? 0,
    destinations,
    canPlace,
    busy,
    canDropBefore:
      !isSource &&
      !!dragged &&
      !isBranchedSource(dragged) &&
      dragged.id !== item.id &&
      columnFor(dragged) === columnId &&
      dragged.capabilities.some(
        (capability) => capability.action === "PLACE" && capability.allowed,
      ),
    disabled:
      isSource ||
      busy ||
      (!canPlace &&
        !destinations.some((target) =>
          visibleColumns.some((column) => column.id === target.id),
        )),
    isFirst: cards[0]?.id === item.id,
    isLast: cards.at(-1)?.id === item.id,
  };
}
export function buildChecklistColumnView({
  column,
  columns,
  cards,
  canManage,
  busy,
  filtered,
  draggingColumn,
  dragged,
  dropTargets,
  hasLoadedBoard,
  columnFor,
}: {
  column: BoardColumnModel;
  columns: BoardColumnModel[];
  cards: ChecklistItem[];
  canManage: boolean;
  busy: boolean;
  filtered: boolean;
  draggingColumn?: string;
  dragged?: ChecklistItem;
  dropTargets: Set<string>;
  hasLoadedBoard: boolean;
  columnFor: (item: ChecklistItem) => string;
}): ChecklistColumnView {
  const index = columns.indexOf(column);
  let dropState: ChecklistColumnView["dropState"];
  if (draggingColumn)
    dropState = column.id === draggingColumn ? "blocked" : "allowed";
  else if (dragged)
    dropState = dropTargets.has(column.id) ? "allowed" : "blocked";
  return {
    ...column,
    count: cards.length,
    canManage,
    busy,
    canReorder: canManage && !busy && !filtered,
    isDraggingColumn: !!draggingColumn,
    dropState,
    emptyText: !hasLoadedBoard
      ? "Loading…"
      : filtered
        ? "No matching checklists"
        : "No checklists",
    canDropAtEnd:
      !!dragged &&
      !isBranchedSource(dragged) &&
      columnFor(dragged) === column.id &&
      dragged.capabilities.some(
        (capability) => capability.action === "PLACE" && capability.allowed,
      ),
    previousColumnId: columns[index - 1]?.id,
    nextColumnId: columns[index + 1]?.id,
  };
}
