"use client";

import { TaskCreateDialog } from "./task-create-dialog";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { DragDropProvider } from "@dnd-kit/react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { useBoardNavigation } from "../hooks/boards/use-board-navigation";
import type { ChecklistItem } from "../interfaces/task-types";
import { selectBoardItems } from "../selectors/task-selectors";
import { clearFeedback } from "../slices/task-slice";
import { loadChecklistBoard } from "../thunks/task-thunks";
import { boardTransition } from "../utils/boards/board-transition";
import { BoardColumnsDialog } from "./boards/board-columns-dialog";
import { BoardFilterBar } from "./boards/board-filters";
import { type ChecklistActionDraft } from "./checklist-actions";

import { clearFilters } from "../constants/board";
import { useBoardCommands } from "../hooks/boards/use-board-commands";
import { useBoardDrag } from "../hooks/boards/use-board-drag";
import { useBoardFeedback } from "../hooks/boards/use-board-feedback";
import { useBoardFilters } from "../hooks/boards/use-board-filters";
import type { BoardWorkflow } from "../interfaces/board";
import {
  buildBoardColumns,
  canManageBoard,
  filterBoardCards,
} from "../utils/boards/board-model";
import { BoardWorkflowDialog } from "./boards/board-workflow-dialog";
import { ChecklistBoardCard } from "./boards/checklist-board-card";

import { BoardOptions } from "@/features/tasks/components/boards/board-options";
import {
  buildChecklistCardView,
  buildChecklistColumnView,
} from "../utils/boards/board-views";
import { cardPlacementTarget } from "../utils/boards/card-placement-target";
import { BoardFeedback } from "./boards/board-feedback";
import { ChecklistBoardColumn } from "./boards/checklist-board-column";
export function ChecklistBoard({
  projectId,
  onOpenWork,
}: {
  projectId: string;
  onOpenWork?: (target: { taskId: string; itemId?: string }) => void;
}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const state = useAppSelector((s) => s.tasks);
  const rows = useAppSelector(selectBoardItems);
  const userId = useAppSelector((s) => s.identity.profile?.id);
  const [branching, setBranching] = useState<ChecklistItem>();
  const project = useAppSelector((s) => s.projects.current);
  const [workflow, setWorkflow] = useState<BoardWorkflow>();
  const [workflowDraft, setWorkflowDraft] =
    useState<Partial<ChecklistActionDraft>>();
  function openWorkflow(next: BoardWorkflow) {
    setWorkflowDraft(undefined);
    setWorkflow(next);
  }
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const [addingColumn, setAddingColumn] = useState(false);
  const navigationHelpId = useId();
  const grid = useRef<HTMLDivElement>(null);
  const { panning, ...panHandlers } = useBoardNavigation(
    grid,
    !state.board.error || state.board.total !== undefined,
  );
  const restoreCardFocusRef = useRef<string>(undefined);
  const membershipId = project?.membership.id;
  const { filters, updateFilters } = useBoardFilters();
  const { columns, visibleColumns, columnFor } = buildBoardColumns(
    project,
    filters,
  );
  const canManage = canManageBoard(project);
  const { movingId, reorderColumn, placeCard, move } = useBoardCommands({
    projectId,
    columns,
    saving: state.saving,
    setFeedback,
    openWorkflow,
    restoreCardFocusRef,
  });

  function destinations(item: ChecklistItem) {
    const currentColumn = columnFor(item);
    return columns.flatMap((column) => {
      if (column.id === currentColumn) return [];
      const transition = boardTransition(item, column.stage, column.status);
      return "reason" in transition ? [] : [{ ...column, transition }];
    });
  }

  const { draggedId, draggingColumn, onDragStart, onDragEnd, plugins } =
    useBoardDrag({
      rows,
      columns,
      columnFor,
      destinations,
      reorderColumn,
      placeCard,
      move,
    });
  const dragged = rows.find(({ id }) => id === draggedId);
  const dropTargets = new Set(
    dragged
      ? [
          ...destinations(dragged).map(({ id }) => id),
          ...(dragged.capabilities.some(
            (c) => c.action === "PLACE" && c.allowed,
          )
            ? [columnFor(dragged)]
            : []),
        ]
      : [],
  );

  useBoardFeedback(feedback, movingId, restoreCardFocusRef, grid, setFeedback);
  const { filtered, cardsByColumn, matchCount, taskChoices } = filterBoardCards(
    rows,
    state.entities,
    filters,
    membershipId,
    columnFor,
  );
  const ready = state.board.total !== undefined;
  const busy = Boolean(movingId) || state.saving;

  function openWork(taskId: string, itemId?: string) {
    if (onOpenWork) onOpenWork({ taskId, itemId });
    else
      router.push(
        `/projects/${projectId}/tasks/${taskId}${itemId ? `/checklists/${itemId}` : ""}`,
      );
  }

  function closeWorkflow(completed = false) {
    if (completed && workflow) {
      setFeedback({
        text: workflow.destination
          ? `“${workflow.item.title}” moved to ${workflow.destination}.`
          : `“${workflow.item.title}” updated.`,
      });
    }
    setWorkflow(undefined);
    setWorkflowDraft(undefined);
  }

  return (
    <section
      aria-label="Checklist Kanban"
      className="checklist-board grid min-w-0 gap-4"
    >
      <BoardFilterBar
        filters={filters}
        tasks={taskChoices}
        onChange={updateFilters}
        onClear={() => updateFilters(clearFilters)}
        canFilterMine={Boolean(membershipId)}
        summary={
          <p role="status" className="m-0">
            {ready ? (
              <>
                <strong>{matchCount}</strong>{" "}
                {matchCount === 1 ? "checklist" : "checklists"}
                {filtered ? " matching filters" : ""}
                {state.board.hasMore ? " on loaded pages" : ""}
              </>
            ) : state.board.error ? (
              "Board unavailable"
            ) : (
              "Loading checklists…"
            )}
          </p>
        }
        boardActions={
          <BoardOptions
            canManage={canManage}
            busy={busy}
            setAddingColumn={setAddingColumn}
            visibleColumns={visibleColumns}
            grid={grid}
          />
        }
      />
      <p className="m-0 text-xs text-slate-600">
        Each card is a checklist. Submit completed work for review; the reviewer
        accepts it to mark it done.
      </p>
      <BoardColumnsDialog
        projectId={projectId}
        open={addingColumn}
        onClose={() => setAddingColumn(false)}
      />
      <BoardFeedback
        projectId={projectId}
        board={state.board}
        feedback={feedback}
        setFeedback={setFeedback}
        ready={ready}
        matchCount={matchCount}
        filtered={filtered}
        clearFilters={() => updateFilters(clearFilters)}
      />
      <p id={navigationHelpId} className="sr-only">
        Drag card grips to reorder. Scroll horizontally or drag empty space to
        see more columns.
      </p>
      <DragDropProvider
        plugins={plugins}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        {(!state.board.error || ready) && (
          <div
            ref={grid}
            {...panHandlers}
            data-panning={panning || undefined}
            role="region"
            aria-label="Kanban columns"
            aria-describedby={navigationHelpId}
            tabIndex={0}
            aria-busy={state.board.loading}
            className="checklist-board-canvas relative grid cursor-grab data-panning:cursor-grabbing data-panning:select-none auto-cols-[min(19rem,85vw)] grid-flow-col items-start gap-3 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-slate-100/70 p-2.5 sm:p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {visibleColumns.map((column) => {
              const cards = cardsByColumn.get(column.id) ?? [];
              return (
                <ChecklistBoardColumn
                  key={column.id}
                  column={buildChecklistColumnView({
                    column,
                    columns,
                    cards,
                    canManage,
                    busy,
                    filtered,
                    draggingColumn,
                    dragged,
                    dropTargets,
                    hasLoadedBoard: ready,
                    columnFor,
                  })}
                  onReorder={(targetId) =>
                    void reorderColumn(column.id, targetId)
                  }
                >
                  {cards.map((row) => (
                    <ChecklistBoardCard
                      key={row.id}
                      card={buildChecklistCardView({
                        item: row,
                        task: state.entities[row.taskId],
                        cards,
                        dragged,
                        columnId: column.id,
                        visibleColumns,
                        destinations: destinations(row),
                        busy,
                        columnFor,
                      })}
                      onReorder={(direction) =>
                        void placeCard(
                          row,
                          cardPlacementTarget(cards, row.id, direction),
                        )
                      }
                      onMove={(destination) => void move(row, destination)}
                      onBranch={
                        userId &&
                        state.entities[row.taskId]?.assigneeUserIds?.includes(
                          userId,
                        )
                          ? () => setBranching(row)
                          : undefined
                      }
                      onOpen={() => openWork(row.taskId, row.id)}
                      onOpenTask={() => openWork(row.taskId)}
                      onWorkflow={() => {
                        setFeedback(undefined);
                        dispatch(clearFeedback());
                        openWorkflow({ item: row });
                      }}
                    />
                  ))}
                </ChecklistBoardColumn>
              );
            })}
          </div>
        )}
      </DragDropProvider>
      {state.board.hasMore && (
        <Button
          variant="secondary"
          className="justify-self-start"
          disabled={state.board.loading}
          onClick={() =>
            void dispatch(
              loadChecklistBoard({
                projectId,
                offset: state.board.nextOffset ?? 0,
              }),
            )
          }
        >
          Load more checklists
        </Button>
      )}
      {branching && (
        <TaskCreateDialog
          projectId={projectId}
          branchFrom={{
            checklistItemId: branching.id,
            expectedRevision: branching.revision,
          }}
          onClose={() => setBranching(undefined)}
        />
      )}
      <BoardWorkflowDialog
        projectId={projectId}
        workflow={workflow}
        workflowDraft={workflowDraft}
        setWorkflowDraft={setWorkflowDraft}
        closeWorkflow={closeWorkflow}
      />
    </section>
  );
}
