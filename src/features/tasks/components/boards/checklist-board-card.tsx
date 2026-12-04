"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { BoardPlacementTarget } from "@/features/tasks/components/boards/board-drag-controls";
import { DraggableBoardCard } from "@/features/tasks/components/boards/draggable-board-card";
import { checklistNextAction } from "@/features/tasks/utils/checklist-workflow";
import {
  ActionMenu,
  ActionMenuItem,
  ActionMenuSeparator,
} from "@/shared/ui/action-menu";
import { checklistBranchDisabledReason } from "../../utils/checklist-branching";
import {
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  ArrowUpRight,
  CornerUpLeft,
  GitBranch,
  SlidersHorizontal,
  ArrowRight,
} from "lucide-react";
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
  onBranch,
}: {
  card: ChecklistCardView;
  onReorder: (direction: CardReorderDirection) => void;
  onMove: (destination: BoardDestination) => void;
  onOpen: () => void;
  onOpenTask: () => void;
  onWorkflow: () => void;
  onBranch?: () => void;
}) {
  const { item: row, destinations: allowed, canPlace, busy } = card;
  const branchDisabledReason = checklistBranchDisabledReason({
    stage: row.effectiveStage,
    linkedChildTaskId: row.linkedChildTaskId,
    canExecute: !!onBranch,
    busy,
  });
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
        title={decodeDisplayText(row.title)}
        taskTitle={card.taskTitle}
        handoff={checklistNextAction(row)}
        description={decodeDisplayText(row.description)}
        reportee={card.reporteeName}
        assignees={card.assigneeNames}
        assigneeCount={card.assigneeCount}
        endDate={row.manualFinishDate}
        done={row.effectiveStage === "DONE"}
        stage={row.effectiveStage}
        disabled={card.disabled}
        onOpen={onOpen}
        onOpenTask={onOpenTask}
        actions={
          <ActionMenu
            label="Workflow actions"
            compact
            ariaLabel={decodeDisplayText(`Workflow actions for ${row.title}`)}
          >
            <ActionMenuItem icon={<ArrowUpRight size={15} />} onClick={onOpen}>
              Open checklist
            </ActionMenuItem>
            <ActionMenuItem
              icon={<CornerUpLeft size={15} />}
              onClick={onOpenTask}
            >
              Open parent task
            </ActionMenuItem>
            <ActionMenuSeparator />
            {allowed.map((destination) => (
              <ActionMenuItem
                key={destination.id}
                icon={<ArrowRight size={15} />}
                disabled={busy}
                onClick={() => onMove(destination)}
              >
                {normalizeText(
                  destination.transition.action === "REOPEN"
                    ? "Reopen"
                    : destination.transition.action === "MOVE"
                      ? `Move to ${destination.label}`
                      : destination.transition.alternatives
                        ? "Return from review"
                        : actionLabels[destination.transition.action],
                )}
              </ActionMenuItem>
            ))}
            <ActionMenuItem
              icon={<GitBranch size={15} />}
              disabled={!!branchDisabledReason}
              onClick={() => onBranch?.()}
            >
              Add child task
            </ActionMenuItem>
            <ActionMenuItem
              disabled={busy}
              icon={<SlidersHorizontal size={15} />}
              onClick={() => {
                onWorkflow();
              }}
            >
              All workflow actions
            </ActionMenuItem>
            {canPlace && (
              <>
                <ActionMenuSeparator />
                <ActionMenuItem
                  disabled={busy || card.isFirst}
                  icon={<ArrowUp size={15} />}
                  onClick={() => onReorder("up")}
                >
                  Move up
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isLast}
                  icon={<ArrowDown size={15} />}
                  onClick={() => onReorder("down")}
                >
                  Move down
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isFirst}
                  icon={<ChevronsUp size={15} />}
                  onClick={() => onReorder("top")}
                >
                  Move to top
                </ActionMenuItem>
                <ActionMenuItem
                  disabled={busy || card.isLast}
                  icon={<ChevronsDown size={15} />}
                  onClick={() => onReorder("bottom")}
                >
                  Move to bottom
                </ActionMenuItem>
              </>
            )}
          </ActionMenu>
        }
      />
    </Fragment>
  );
}
