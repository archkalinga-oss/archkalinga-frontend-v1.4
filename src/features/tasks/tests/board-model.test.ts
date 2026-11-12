import assert from "node:assert/strict";
import test from "node:test";
import { clearFilters } from "../constants/board";
import type { BoardProject, BoardStatus } from "../interfaces/board";
import type { ChecklistItem, TaskSummary } from "../interfaces/task-types";
import {
  buildBoardColumns,
  canManageBoard,
  filterBoardCards,
} from "../utils/boards/board-model";

function status(overrides: Partial<BoardStatus>): BoardStatus {
  return {
    id: "todo",
    name: "TODO",
    stage: "TODO",
    rank: 0,
    active: true,
    canonical: true,
    revision: 1,
    ...overrides,
  } as BoardStatus;
}
function project(statuses: BoardStatus[]): BoardProject {
  return {
    membership: { id: "member", active: true },
    permissions: ["configuration.manage"],
    statuses,
  } as BoardProject;
}
function checklist(overrides: Partial<ChecklistItem> = {}): ChecklistItem {
  return {
    id: "item",
    projectId: "project",
    taskId: "task",
    title: "Check drawing",
    description: "",
    rank: 0,
    statusId: "todo",
    effectiveStage: "TODO",
    linkedChildTaskId: null,
    deletedAt: null,
    revision: 1,
    durationDays: null,
    earliestStartDate: null,
    manualStartDate: null,
    manualFinishDate: null,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    advisories: [],
    capabilities: [],
    ...overrides,
  };
}

test("board columns retain canonical labels, custom rank and stage fallback", () => {
  const current = project([
    status({ name: "Ready" }),
    status({ id: "custom", canonical: false, name: "Waiting", rank: 2 }),
    status({ id: "inactive", canonical: false, active: false }),
    status({ id: "review-custom", canonical: false, stage: "IN_REVIEW" }),
  ]);
  const model = buildBoardColumns(current, { ...clearFilters, stage: "TODO" });
  assert.deepEqual(
    model.visibleColumns.map((column) => column.label),
    ["Ready", "Waiting"],
  );
  assert.equal(model.columnFor(checklist({ statusId: "custom" })), "custom");
  assert.equal(model.columnFor(checklist({ statusId: "inactive" })), "TODO");
  assert.equal(
    model.columnFor(
      checklist({ statusId: "custom", effectiveStage: "IN_PROGRESS" }),
    ),
    "IN_PROGRESS",
  );
});

test("board search groups and sorts matching cards without changing the source order", () => {
  const rows = [
    checklist({ id: "z", rank: 2 }),
    checklist({ id: "b", rank: 1 }),
    checklist({ id: "a", rank: 1 }),
    checklist({ id: "other", taskId: "other" }),
  ];
  const entities: Record<string, TaskSummary> = {
    task: {
      id: "task",
      title: "Floor plan",
      assigneeMembershipIds: ["member"],
    },
    other: { id: "other", title: "Roof" },
  };
  const result = filterBoardCards(
    rows,
    entities,
    { ...clearFilters, filter: " FLOOR ", mine: true },
    "member",
    (item) => item.effectiveStage ?? "",
  );
  assert.equal(result.matchCount, 3);
  assert.deepEqual(
    result.cardsByColumn.get("TODO")?.map((item) => item.id),
    ["a", "b", "z"],
  );
  assert.deepEqual(
    rows.map((item) => item.id),
    ["z", "b", "a", "other"],
  );
  assert.equal(result.taskChoices.length, 2);
});

test("review filter requires review stage and an allowed acceptance capability", () => {
  const rows = [
    checklist({
      id: "allowed",
      effectiveStage: "IN_REVIEW",
      capabilities: [{ action: "ACCEPT", allowed: true, reason: null }],
    }),
    checklist({ id: "denied", effectiveStage: "IN_REVIEW" }),
    checklist({
      id: "todo",
      capabilities: [{ action: "ACCEPT", allowed: true, reason: null }],
    }),
  ];
  const result = filterBoardCards(
    rows,
    {},
    { ...clearFilters, review: true },
    undefined,
    (item) => item.effectiveStage ?? "",
  );
  assert.deepEqual(
    result.cardsByColumn.get("IN_REVIEW")?.map((item) => item.id),
    ["allowed"],
  );
  assert.equal(result.matchCount, 1);
  assert.equal(
    filterBoardCards(
      rows,
      {},
      { ...clearFilters, mine: true },
      undefined,
      () => "TODO",
    ).matchCount,
    0,
  );
});

test("board management requires active membership and configuration permission", () => {
  const current = project([]);
  assert.equal(canManageBoard(current), true);
  assert.equal(canManageBoard(undefined), false);
  assert.equal(canManageBoard({ ...current, permissions: [] }), false);
  assert.equal(
    canManageBoard({
      ...current,
      membership: { ...current.membership, active: false },
    }),
    false,
  );
});

test("card view preserves placement positions and capability restrictions", async () => {
  const { buildChecklistCardView } =
    await import("../utils/boards/board-views");
  const first = checklist({ id: "first" });
  const middle = checklist({
    id: "middle",
    capabilities: [{ action: "PLACE", allowed: true, reason: null }],
  });
  const last = checklist({ id: "last" });
  const cards = [first, middle, last];
  const input = {
    item: middle,
    task: undefined,
    cards,
    dragged: first,
    columnId: "TODO",
    visibleColumns: [],
    destinations: [],
    busy: false,
    columnFor: () => "TODO",
  };
  const view = buildChecklistCardView(input);
  assert.equal(view.isFirst, false);
  assert.equal(view.isLast, false);
  assert.equal(view.disabled, false);
  assert.equal(view.canDropBefore, false);
  assert.equal(
    buildChecklistCardView({ ...input, dragged: middle }).canDropBefore,
    false,
  );
  assert.equal(
    buildChecklistCardView({
      ...input,
      dragged: { ...first, capabilities: middle.capabilities },
    }).canDropBefore,
    true,
  );
  assert.equal(buildChecklistCardView({ ...input, busy: true }).disabled, true);
  assert.equal(
    buildChecklistCardView({ ...input, item: first }).disabled,
    true,
  );
});

test("column view keeps filtered reorder restrictions and column-drag precedence", async () => {
  const { buildChecklistColumnView } =
    await import("../utils/boards/board-views");
  const column = { id: "TODO", stage: "TODO" as const, label: "To do" };
  const next = { ...column, id: "next" };
  const dragged = checklist({
    capabilities: [{ action: "PLACE", allowed: true, reason: null }],
  });
  const input = {
    column,
    columns: [column, next],
    cards: [],
    canManage: true,
    busy: false,
    filtered: false,
    dragged,
    dropTargets: new Set([column.id]),
    hasLoadedBoard: true,
    columnFor: () => column.id,
  };
  const view = buildChecklistColumnView(input);
  assert.equal(view.canReorder, true);
  assert.equal(view.nextColumnId, "next");
  assert.equal(view.previousColumnId, undefined);
  assert.equal(view.canDropAtEnd, true);
  assert.equal(view.dropState, "allowed");
  assert.equal(
    buildChecklistColumnView({ ...input, filtered: true }).canReorder,
    false,
  );
  assert.equal(
    buildChecklistColumnView({ ...input, draggingColumn: column.id }).dropState,
    "blocked",
  );
  assert.equal(
    buildChecklistColumnView({ ...input, hasLoadedBoard: false }).emptyText,
    "Loading…",
  );
});

test("reordering directions translate to the server place-before targets", async () => {
  const { cardPlacementTarget } =
    await import("../utils/boards/card-placement-target");
  const cards = [{ id: "first" }, { id: "middle" }, { id: "last" }];
  assert.equal(cardPlacementTarget(cards, "middle", "up"), "first");
  assert.equal(cardPlacementTarget(cards, "first", "down"), "last");
  assert.equal(cardPlacementTarget(cards, "middle", "down"), null);
  assert.equal(cardPlacementTarget(cards, "last", "top"), "first");
  assert.equal(cardPlacementTarget(cards, "middle", "bottom"), null);
});
