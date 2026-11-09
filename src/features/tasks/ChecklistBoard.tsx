"use client";

import {
  Accessibility,
  Feedback as DragFeedback,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { Inbox } from "lucide-react";
import { useEffect, useRef, useState, useId } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { Feedback } from "@/shared/components/feedback";
import { userMessage } from "@/shared/lib/user-message";
import {
  BoardColumn,
  BoardPlacementTarget,
  DraggableBoardCard,
  boardStages,
} from "./boards/board-drag-controls";
import { BoardFilterBar, type BoardFilters } from "./boards/board-filters";
import { useBoardNavigation } from "./boards/use-board-navigation";
import {
  boardTransition,
  type BoardTransition,
} from "./boards/board-transition";
import { Fragment } from "react";
import { BoardColumnsDialog } from "./boards/board-columns-dialog";
import { updateStatus } from "@/features/projects/projectSettingsThunks";
import { loadProject } from "@/features/projects/projectThunks";
import { checklistNextAction } from "./checklist-workflow";
import {
  ChecklistActions,
  type ChecklistActionDraft,
} from "./ChecklistActions";
import { selectBoardItems } from "./taskSelectors";
import { clearFeedback } from "./taskSlice";
import { commandChecklist, loadChecklistBoard, loadTask } from "./taskThunks";
import type { Checklist, ChecklistCommand } from "./taskTypes";

type Transition = BoardTransition;
type Workflow = {
  item: Checklist;
  transition?: Transition;
  destination?: string;
};
const clearFilters: BoardFilters = {
  filter: "",
  stage: "",
  task: "",
  mine: false,
  review: false,
};
const actionLabels: Partial<Record<ChecklistCommand["action"], string>> = {
  SUBMIT: "Submit for review",
  ACCEPT: "Accept and mark done",
  WITHDRAW: "Withdraw submission",
  REJECT: "Request changes",
  REOPEN: "Reopen checklist",
};

const boardAccessibility = Accessibility.configure({
  screenReaderInstructions: {
    draggable:
      "Press Space to pick up a checklist. Use the arrow keys to move it, Space to drop it, or Escape to cancel.",
  },
  announcements: {
    dragstart: ({ operation }: DragStartEvent) =>
      `Picked up ${operation.source?.data.title ?? "checklist"}.`,
    dragover: ({ operation }: DragOverEvent) =>
      operation.target
        ? `Over ${operation.target.data.label ?? "destination"}.`
        : "No available drop target.",
    dragend: ({ operation, canceled }: DragEndEvent) => {
      if (canceled) return "Move cancelled.";
      return operation.target
        ? `Dropped in ${operation.target.data.label ?? "destination"}.`
        : "Checklist returned to its column.";
    },
  },
});

const boardDragFeedback = DragFeedback.configure({ dropAnimation: null });

function scrollToColumn(
  board: HTMLDivElement,
  column: HTMLElement,
  behavior: ScrollBehavior = "instant",
) {
  const first = board.firstElementChild as HTMLElement | null;
  board.scrollTo({
    left: column.offsetLeft - (first?.offsetLeft ?? 0),
    behavior,
  });
}

export function ChecklistBoard({
  projectId,
  onOpenWork,
}: {
  projectId: string;
  onOpenWork?: (target: { taskId: string; itemId?: string }) => void;
}) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useSearchParams();
  const state = useAppSelector((s) => s.tasks);
  const rows = useAppSelector(selectBoardItems);
  const project = useAppSelector((s) => s.projects.current);
  const [workflow, setWorkflow] = useState<Workflow>();
  const [workflowDraft, setWorkflowDraft] =
    useState<Partial<ChecklistActionDraft>>();
  function openWorkflow(next: Workflow) {
    setWorkflowDraft(undefined);
    setWorkflow(next);
  }
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const [draggedId, setDraggedId] = useState<string>();
  const [movingId, setMovingId] = useState<string>();
  const [addingColumn, setAddingColumn] = useState(false);
  const [draggingColumn, setDraggingColumn] = useState<string>();
  const moving = useRef(false);
  const navigationHelpId = useId();
  const grid = useRef<HTMLDivElement>(null);
  const { panning, ...panHandlers } = useBoardNavigation(
    grid,
    !state.board.error || state.board.total !== undefined,
  );
  const restoreCardFocus = useRef<string>(undefined);
  const membershipId = project?.membership.id;
  const filters: BoardFilters = {
    filter: params.get("filter") ?? "",
    stage: boardStages.some(({ id }) => id === params.get("stage"))
      ? params.get("stage")!
      : "",
    task: params.get("task") ?? "",
    mine: params.get("mine") === "true",
    review: params.get("review") === "true",
  };

  function updateFilters(values: Partial<BoardFilters>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, String(value));
      else next.delete(key);
    }
    window.history.replaceState(null, "", `?${next}`);
  }

  const statuses = project?.statuses ?? [];
  const custom = statuses
    .filter(
      (status) =>
        status.active &&
        !status.canonical &&
        (status.stage === "TODO" || status.stage === "IN_PROGRESS"),
    )
    .sort((a, b) => a.rank - b.rank);
  const canManage = Boolean(
    project?.membership.active &&
    (Array.isArray(project?.permissions)
      ? project.permissions.includes("*") ||
        project.permissions.includes("configuration.manage")
      : project?.permissions &&
        typeof project.permissions === "object" &&
        project.permissions["configuration.manage"]),
  );
  const columns = boardStages
    .flatMap(({ id: stage, label }) => [
      {
        id: stage as string,
        stage,
        label: (() => {
          const name = statuses.find(
            (status) =>
              status.active && status.canonical && status.stage === stage,
          )?.name;
          return !name || name === stage ? label : name;
        })(),
        status: statuses.find(
          (status) =>
            status.active && status.canonical && status.stage === stage,
        ),
      },
      ...custom
        .filter((status) => status.stage === stage)
        .map((status) => ({
          id: status.id,
          stage,
          label: status.name,
          status,
        })),
    ])
    .sort(
      (a, b) =>
        (a.status?.rank ?? 0) - (b.status?.rank ?? 0) ||
        a.id.localeCompare(b.id),
    );
  const visibleColumns = columns.filter(
    ({ stage }) => !filters.stage || stage === filters.stage,
  );
  const columnFor = (item: Checklist) =>
    custom.find(
      (status) =>
        status.id === item.statusId && status.stage === item.effectiveStage,
    )?.id ??
    item.effectiveStage ??
    "";

  async function reorderColumn(sourceId: string, targetId: string) {
    const ordered = columns.slice();
    const from = ordered.findIndex((c) => c.id === sourceId);
    const to = ordered.findIndex((c) => c.id === targetId);
    if (from < 0 || to < 0 || from === to || moving.current) return;
    ordered.splice(to, 0, ordered.splice(from, 1)[0]);
    moving.current = true;
    setMovingId(`column:${sourceId}`);
    try {
      // Each existing status uses its own revision; a conflict stops further writes.
      for (const [rank, column] of ordered.entries()) {
        if (column.status && column.status.rank !== rank)
          await dispatch(
            updateStatus({
              projectId,
              id: column.status.id,
              body: {
                name: column.label,
                rank,
                expectedRevision: column.status.revision,
              },
            }),
          ).unwrap();
      }
      setFeedback({ text: "Column order saved for the project." });
    } catch {
      setFeedback({
        text: "Column order could not be fully saved. The board has been refreshed; try again.",
        error: true,
      });
    } finally {
      await dispatch(loadProject(projectId));
      moving.current = false;
      setMovingId(undefined);
    }
  }

  async function placeCard(item: Checklist, beforeItemId: string | null) {
    if (moving.current || !item.statusId) return;
    moving.current = true;
    setMovingId(item.id);
    setFeedback({ text: "Saving card order…" });
    try {
      await dispatch(
        commandChecklist({
          projectId,
          taskId: item.taskId,
          itemId: item.id,
          body: {
            action: "PLACE",
            targetStatusId: item.statusId,
            placement: { beforeItemId },
            expectedRevision: item.revision,
            idempotencyKey: crypto.randomUUID(),
          },
        }),
      ).unwrap();
      await dispatch(loadChecklistBoard({ projectId })).unwrap();
      restoreCardFocus.current = item.id;
      setFeedback({ text: `Order saved for “${item.title}”.` });
    } catch {
      setFeedback({
        text: "The card could not be reordered. Refresh the board and try again.",
        error: true,
      });
    } finally {
      moving.current = false;
      setMovingId(undefined);
    }
  }

  function destinations(item: Checklist) {
    const currentColumn = columnFor(item);
    return columns.flatMap((column) => {
      if (column.id === currentColumn) return [];
      const transition = boardTransition(item, column.stage, column.status);
      return "reason" in transition ? [] : [{ ...column, transition }];
    });
  }

  type Destination = ReturnType<typeof destinations>[number];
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

  async function move(item: Checklist, destination: Destination) {
    if (moving.current || state.saving) return;
    setFeedback(undefined);
    if (destination.transition.action !== "MOVE") {
      dispatch(clearFeedback());
      openWorkflow({
        item,
        transition: destination.transition,
        destination: destination.label,
      });
      return;
    }
    moving.current = true;
    setMovingId(item.id);
    setFeedback({ text: `Moving “${item.title}”…` });
    try {
      await dispatch(
        commandChecklist({
          projectId,
          taskId: item.taskId,
          itemId: item.id,
          body: {
            ...destination.transition,
            expectedRevision: item.revision,
            idempotencyKey: crypto.randomUUID(),
          },
        }),
      ).unwrap();
      restoreCardFocus.current = item.id;
      setFeedback({ text: `“${item.title}” moved to ${destination.label}.` });
    } catch (error) {
      const message =
        typeof error === "object" && error && "message" in error
          ? String(error.message)
          : error;
      setFeedback({
        text: userMessage(
          message,
          "The move could not be confirmed. Refresh the board before trying again.",
        ),
        error: true,
      });
    } finally {
      moving.current = false;
      setMovingId(undefined);
    }
  }

  useEffect(() => {
    if (!feedback || feedback.error || movingId) return;
    const cardId = restoreCardFocus.current;
    restoreCardFocus.current = undefined;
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
  }, [feedback, movingId]);

  const workflowTaskId = workflow?.item.taskId;
  useEffect(() => {
    if (!workflowTaskId) return;
    const pending = dispatch(loadTask({ projectId, taskId: workflowTaskId }));
    return () => pending.abort();
  }, [dispatch, projectId, workflowTaskId]);

  const term = filters.filter.trim().toLowerCase();
  const filtered = Boolean(
    term || filters.stage || filters.task || filters.mine || filters.review,
  );
  const cardsByColumn = new Map<string, Checklist[]>();
  const taskOptions = new Map<string, string>();
  let matchCount = 0;
  for (const row of rows) {
    const task = state.entities[row.taskId];
    const taskTitle = task?.title ?? "Task";
    taskOptions.set(row.taskId, taskTitle);
    if (filters.stage && row.effectiveStage !== filters.stage) continue;
    if (filters.task && row.taskId !== filters.task) continue;
    if (
      filters.review &&
      !(
        row.effectiveStage === "IN_REVIEW" &&
        row.capabilities.some((cap) => cap.action === "ACCEPT" && cap.allowed)
      )
    )
      continue;
    if (
      filters.mine &&
      (!membershipId || !task?.assigneeMembershipIds?.includes(membershipId))
    )
      continue;
    if (term && !`${row.title} ${taskTitle}`.toLowerCase().includes(term))
      continue;
    const column = columnFor(row);
    if (!column) continue;
    const cards = cardsByColumn.get(column) ?? [];
    cards.push(row);
    cardsByColumn.set(column, cards);
    matchCount++;
  }
  for (const cards of cardsByColumn.values())
    cards.sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
  if (filters.task && !taskOptions.has(filters.task))
    taskOptions.set(
      filters.task,
      state.entities[filters.task]?.title ?? "Selected task",
    );
  const taskChoices = [...taskOptions]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const item = workflow ? state.checklists[workflow.item.id] : undefined;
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
    <section aria-label="Checklist Kanban" className="grid min-w-0 gap-4">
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
          <ActionMenu label="Board options" compact>
            {canManage && (
              <ActionMenuItem
                disabled={busy}
                onClick={() => setAddingColumn(true)}
              >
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
                    {column.label}
                  </ActionMenuItem>
                ))}
              </>
            )}
            <p className="mt-1 max-w-60 border-t border-slate-100 px-3 pt-2 pb-1 text-xs leading-relaxed text-slate-500">
              Drag empty space or Shift + scroll to pan the board. Use a card’s
              grip to move it.
            </p>
          </ActionMenu>
        }
      />
      <BoardColumnsDialog
        projectId={projectId}
        open={addingColumn}
        onClose={() => setAddingColumn(false)}
      />
      {state.board.error && (
        <Feedback
          message={state.board.error}
          fallback="Your board couldn’t be loaded. Try refreshing it."
          busy={state.board.loading}
          onRetry={() => void dispatch(loadChecklistBoard({ projectId }))}
        />
      )}
      {feedback && !feedback.error && (
        <p
          role="status"
          className="pointer-events-none fixed right-4 bottom-4 z-40 max-w-[min(23rem,calc(100vw-2rem))] rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-emerald-900 shadow-lg"
        >
          {feedback.text}
        </p>
      )}
      {feedback?.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
        >
          <p className="text-rose-800">{feedback.text}</p>
          <Button
            variant="secondary"
            disabled={state.board.loading}
            onClick={async () => {
              const result = await dispatch(loadChecklistBoard({ projectId }));
              if (loadChecklistBoard.fulfilled.match(result))
                setFeedback(undefined);
            }}
          >
            Refresh board
          </Button>
        </div>
      )}
      {ready && !matchCount && !state.board.loading && !state.board.error && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Inbox size={22} className="text-slate-500" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-medium text-slate-800">
              {filtered
                ? "No checklists match these filters"
                : "No checklists on this board yet"}
            </p>
            <p className="text-sm text-slate-600">
              {state.board.hasMore
                ? "Load more checklist work to search the remaining pages."
                : filtered
                  ? "Clear the filters to see all checklist work."
                  : "Checklists will appear here as they’re added to project tasks."}
            </p>
          </div>
          {filtered && (
            <Button
              variant="secondary"
              onClick={() => updateFilters(clearFilters)}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}
      <p id={navigationHelpId} className="sr-only">
        Drag empty space to pan. Use horizontal scrolling or Shift plus the
        mouse wheel. Drag card grips to reorder cards.
      </p>
      <DragDropProvider
        plugins={(defaults) =>
          defaults.map((plugin) => {
            if (plugin === Accessibility) return boardAccessibility;
            if (plugin === DragFeedback) return boardDragFeedback;
            return plugin;
          })
        }
        onDragStart={(event) => {
          if (event.operation.source?.data.kind === "column")
            setDraggingColumn(String(event.operation.source.data.columnId));
          else setDraggedId(String(event.operation.source?.id ?? ""));
        }}
        onDragEnd={(event) => {
          setDraggedId(undefined);
          setDraggingColumn(undefined);
          if (event.canceled) return;
          if (event.operation.source?.data.kind === "column") {
            const targetId = String(event.operation.target?.id ?? "");
            if (columns.some((c) => c.id === targetId))
              void reorderColumn(
                String(event.operation.source.data.columnId),
                targetId,
              );
            return;
          }
          const source = rows.find(
            ({ id }) => id === event.operation.source?.id,
          );
          if (!source) return;
          const targetId = String(event.operation.target?.id ?? "");
          if (targetId.startsWith("place:")) {
            const beforeId = targetId.startsWith("place:end:")
              ? "end"
              : targetId.slice(6);
            const before = rows.find((row) => row.id === beforeId);
            if (
              source.capabilities.some(
                (c) => c.action === "PLACE" && c.allowed,
              ) &&
              (beforeId === "end" ||
                (before &&
                  before.id !== source.id &&
                  columnFor(before) === columnFor(source)))
            )
              void placeCard(source, beforeId === "end" ? null : beforeId);
            return;
          }
          const target = destinations(source).find(
            ({ id }) => id === event.operation.target?.id,
          );
          if (target) void move(source, target);
        }}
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
            className="relative grid cursor-grab data-panning:cursor-grabbing data-panning:select-none auto-cols-[min(19rem,85vw)] grid-flow-col items-start gap-3 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200/80 bg-slate-100/70 p-2.5 sm:p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {visibleColumns.map((column) => {
              const cards = cardsByColumn.get(column.id) ?? [];
              return (
                <BoardColumn
                  key={column.id}
                  id={column.id}
                  stage={column.stage}
                  label={column.label}
                  count={cards.length}
                  canReorder={canManage && !busy && !filtered}
                  columnDrag={Boolean(draggingColumn)}
                  actions={
                    canManage && (
                      <ActionMenu
                        compact
                        label="Column options"
                        ariaLabel={`Column options for ${column.label}`}
                      >
                        <ActionMenuItem
                          disabled={busy || columns.indexOf(column) === 0}
                          onClick={() =>
                            void reorderColumn(
                              column.id,
                              columns[columns.indexOf(column) - 1]?.id,
                            )
                          }
                        >
                          Move left
                        </ActionMenuItem>
                        <ActionMenuItem
                          disabled={
                            busy ||
                            columns.indexOf(column) === columns.length - 1
                          }
                          onClick={() =>
                            void reorderColumn(
                              column.id,
                              columns[columns.indexOf(column) + 1]?.id,
                            )
                          }
                        >
                          Move right
                        </ActionMenuItem>
                      </ActionMenu>
                    )
                  }
                  dropState={
                    draggingColumn
                      ? column.id === draggingColumn
                        ? "blocked"
                        : "allowed"
                      : dragged
                        ? dropTargets.has(column.id)
                          ? "allowed"
                          : "blocked"
                        : undefined
                  }
                  emptyText={
                    !ready
                      ? "Loading…"
                      : filtered
                        ? "No matching checklists"
                        : "No checklists"
                  }
                >
                  {cards.map((row) => {
                    const task = state.entities[row.taskId];
                    const allowed = destinations(row);
                    const canPlace = row.capabilities.some(
                      (c) => c.action === "PLACE" && c.allowed,
                    );
                    return (
                      <Fragment key={row.id}>
                        <BoardPlacementTarget
                          id={`place:${row.id}`}
                          label={`Place before ${row.title}`}
                          disabled={
                            !dragged ||
                            dragged.id === row.id ||
                            columnFor(dragged) !== column.id ||
                            !dragged.capabilities.some(
                              (c) => c.action === "PLACE" && c.allowed,
                            )
                          }
                        />
                        <DraggableBoardCard
                          key={row.id}
                          id={row.id}
                          title={row.title}
                          taskTitle={task?.title ?? "Task"}
                          handoff={checklistNextAction(row)}
                          description={row.description}
                          reportee={
                            task?.reportee &&
                            (!task.reporteeUserId ||
                              task.reportee.id === task.reporteeUserId)
                              ? task.reportee.displayName
                              : task?.assignees?.find(
                                  (person) => person.id === task.reporteeUserId,
                                )?.displayName
                          }
                          assignees={(task?.assignees ?? [])
                            .filter(
                              (person) =>
                                task?.assigneeUserIds?.includes(person.id) ??
                                true,
                            )
                            .map(({ displayName }) => displayName)}
                          assigneeCount={
                            task?.assigneeMembershipIds?.length ??
                            task?.assignees?.length ??
                            0
                          }
                          endDate={row.manualFinishDate}
                          done={row.effectiveStage === "DONE"}
                          disabled={
                            busy ||
                            (!canPlace &&
                              !allowed.some((target) =>
                                visibleColumns.some(
                                  ({ id }) => id === target.id,
                                ),
                              ))
                          }
                          onOpen={() => openWork(row.taskId, row.id)}
                          onOpenTask={() => openWork(row.taskId)}
                          actions={
                            <ActionMenu
                              label="Workflow actions"
                              compact
                              ariaLabel={`Workflow actions for ${row.title}`}
                            >
                              {canPlace && (
                                <>
                                  <ActionMenuItem
                                    disabled={busy || cards[0]?.id === row.id}
                                    onClick={() =>
                                      void placeCard(
                                        row,
                                        cards[cards.indexOf(row) - 1]?.id ??
                                          null,
                                      )
                                    }
                                  >
                                    Move up
                                  </ActionMenuItem>
                                  <ActionMenuItem
                                    disabled={
                                      busy || cards.at(-1)?.id === row.id
                                    }
                                    onClick={() =>
                                      void placeCard(
                                        row,
                                        cards[cards.indexOf(row) + 2]?.id ??
                                          null,
                                      )
                                    }
                                  >
                                    Move down
                                  </ActionMenuItem>
                                  <ActionMenuItem
                                    disabled={busy || cards[0]?.id === row.id}
                                    onClick={() =>
                                      void placeCard(row, cards[0]?.id ?? null)
                                    }
                                  >
                                    Move to top
                                  </ActionMenuItem>
                                  <ActionMenuItem
                                    disabled={
                                      busy || cards.at(-1)?.id === row.id
                                    }
                                    onClick={() => void placeCard(row, null)}
                                  >
                                    Move to bottom
                                  </ActionMenuItem>
                                </>
                              )}
                              {allowed.map((destination) => (
                                <ActionMenuItem
                                  key={destination.id}
                                  disabled={busy}
                                  onClick={() => void move(row, destination)}
                                >
                                  {destination.transition.action === "MOVE"
                                    ? destination.label
                                    : `${destination.label} · ${destination.transition.alternatives ? "Return from review" : actionLabels[destination.transition.action]}`}
                                </ActionMenuItem>
                              ))}
                              <ActionMenuItem
                                disabled={busy}
                                onClick={() => {
                                  setFeedback(undefined);
                                  dispatch(clearFeedback());
                                  openWorkflow({ item: row });
                                }}
                              >
                                All workflow actions
                              </ActionMenuItem>
                            </ActionMenu>
                          }
                        />
                      </Fragment>
                    );
                  })}
                  <BoardPlacementTarget
                    id={`place:end:${column.id}`}
                    label={`Place at bottom of ${column.label}`}
                    disabled={
                      !dragged ||
                      columnFor(dragged) !== column.id ||
                      !dragged.capabilities.some(
                        (c) => c.action === "PLACE" && c.allowed,
                      )
                    }
                  />
                </BoardColumn>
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
      <Modal
        open={Boolean(workflow)}
        onOpenChange={(open) => {
          if (!open && !state.saving) closeWorkflow();
        }}
        title={
          workflow?.transition?.alternatives
            ? "Return from review"
            : workflow?.transition
              ? (actionLabels[workflow.transition.action] ?? "Confirm move")
              : "Checklist workflow"
        }
        description={
          workflow?.destination
            ? `Move “${workflow.item.title}” to ${workflow.destination}.`
            : workflow?.item.title
        }
      >
        {workflow && (
          <div className="grid gap-4">
            {state.detailLoading[workflow.item.taskId] ? (
              <p role="status">Checking current workflow permissions…</p>
            ) : state.detailErrors[workflow.item.taskId] ? (
              <Feedback
                message={state.detailErrors[workflow.item.taskId]}
                fallback="Could not load current workflow permissions."
                onRetry={() =>
                  void dispatch(
                    loadTask({ projectId, taskId: workflow.item.taskId }),
                  )
                }
              />
            ) : item ? (
              <ChecklistActions
                key={item.id}
                item={item}
                initialTransition={workflow.transition}
                draft={workflowDraft}
                onDraftChange={(patch) =>
                  setWorkflowDraft((previous) => ({ ...previous, ...patch }))
                }
                onCompleted={() => closeWorkflow(true)}
                onCancel={closeWorkflow}
              />
            ) : (
              <p>This checklist is no longer available.</p>
            )}
            {state.error && (
              <p role="alert" className="text-rose-800">
                {userMessage(
                  state.error,
                  "The workflow action could not be saved. Please try again.",
                )}
              </p>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
