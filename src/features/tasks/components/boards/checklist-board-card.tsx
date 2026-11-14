"use client";
import { BoardPlacementTarget } from "@/features/tasks/components/boards/board-drag-controls";
import { DraggableBoardCard } from "@/features/tasks/components/boards/draggable-board-card";
import { checklistNextAction } from "@/features/tasks/utils/checklist-workflow";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Fragment } from "react";
import type {
  CardReorderDirection,
  ChecklistCardView,
} from "../../interfaces/board-views";

import { actionLabels } from "../../constants/board";
import type { BoardDestination } from "../../interfaces/board";
export function ChecklistBoardCard({
  card,
  onReorder,
  onMove,
  onOpen,
  onOpenTask,
  onWorkflow,
}: {
  card: ChecklistCardView;
  onReorder: (direction: CardReorderDirection) => void;
  onMove: (destination: BoardDestination) => void;
  onOpen: () => void;
  onOpenTask: () => void;
  onWorkflow: () => void;
}) {
  const { item: row, destinations: allowed, canPlace, busy } = card;
  return (
    <Fragment key={row.id}>
      <BoardPlacementTarget
        id={`place:${row.id}`}
        label={`Place before ${row.title}`}
        disabled={!card.canDropBefore}
      />
      <DraggableBoardCard
        key={row.id}
        id={row.id}
        title={row.title}
        taskTitle={card.taskTitle}
        handoff={checklistNextAction(row)}
        description={row.description}
        reportee={card.reporteeName}
        assignees={card.assigneeNames}
        assigneeCount={card.assigneeCount}
        endDate={row.manualFinishDate}
        done={row.effectiveStage === "DONE"}
        disabled={card.disabled}
        onOpen={onOpen}
        onOpenTask={onOpenTask}
        actions={
          <ActionMenu
            label="Workflow actions"
            compact
            ariaLabel={`Workflow actions for ${row.title}`}
          >
            {canPlace && (
              <>
                <ActionMenuItem
                  disabled={busy || card.isFirst}
                  onClick={() => onReorder("up")}
                >
                  Move up
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isLast}
                  onClick={() => onReorder("down")}
                >
                  Move down
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isFirst}
                  onClick={() => onReorder("top")}
                >
                  Move to top
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isLast}
                  onClick={() => onReorder("bottom")}
                >
                  Move to bottom
                </ActionMenuItem>
              </>
            )}
            {allowed.map((destination) => (
              <ActionMenuItem
                key={destination.id}
                disabled={busy}
                onClick={() => onMove(destination)}
              >
                {destination.transition.action === "MOVE"
                  ? `Move to ${destination.label}`
                  : `${destination.label} · ${destination.transition.alternatives ? "Return from review" : actionLabels[destination.transition.action]}`}
              </ActionMenuItem>
            ))}
            <ActionMenuItem
              disabled={busy}
              onClick={() => {
                onWorkflow();
              }}
            >
              All workflow actions
            </ActionMenuItem>
          </ActionMenu>
        }
      />
    </Fragment>
  );
}
