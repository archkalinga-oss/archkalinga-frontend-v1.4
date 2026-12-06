import assert from "node:assert/strict";
import test from "node:test";
import type { ScheduleState } from "../interfaces/schedule-state";
import {
  parseLocalDate,
  collapsedScheduleIds,
  toGanttLinks,
  toGanttTasks,
  toScheduleRows,
} from "../utils/gantt-adapter";
type Projection = NonNullable<ScheduleState["projection"]>;

test("Collapse all survives pagination while individual expansion and search remain usable", () => {
  const firstPage = [
    { id: "a", kind: "task", currentTitle: "First task" },
    {
      id: "a1",
      kind: "checklist",
      parentTaskId: "a",
      currentTitle: "First check",
    },
  ] as Projection["items"];
  const laterPage = [
    ...firstPage,
    { id: "b", kind: "task", currentTitle: "Later task" },
    {
      id: "b1",
      kind: "checklist",
      parentTaskId: "b",
      currentTitle: "Final check",
    },
  ] as Projection["items"];
  const ids = (
    items: Projection["items"],
    exceptions = new Set<string>(),
    query = "",
  ) =>
    toScheduleRows(
      items,
      {},
      collapsedScheduleIds(items, true, exceptions),
      query,
    ).map(({ item }) => item.id);
  assert.deepEqual(ids(firstPage), ["a"]);
  assert.deepEqual(ids(laterPage), ["a", "b"]);
  assert.deepEqual(ids(laterPage, new Set(["a"])), ["a", "a1", "b"]);
  assert.deepEqual(ids(laterPage, new Set(), "Final check"), ["b", "b1"]);
  assert.deepEqual(ids(laterPage), ["a", "b"]);
  assert.equal(
    toScheduleRows(
      laterPage,
      {},
      collapsedScheduleIds(laterPage, false, new Set()),
    ).length,
    4,
  );
});

test("Gantt tasks preserve calendar days and prefer current task names", () => {
  const items = [
    {
      id: "task",
      kind: "task",
      currentTitle: "Old task",
      earlyStart: "2026-11-12",
      earlyFinish: "2026-11-13",
    },
    {
      id: "checklist",
      kind: "checklist",
      currentTitle: "Checklist title",
      earlyStart: "2026-11-13",
      earlyFinish: "2026-11-14",
    },
  ] as Projection["items"];
  const result = toGanttTasks(items, {
    task: { id: "task", title: "Current task" },
    checklist: { id: "checklist", title: "Unrelated task title" },
  });
  assert.deepEqual(
    result.map((item) => item.text),
    ["Current task", "Checklist title"],
  );
  const date = parseLocalDate("2026-11-12");
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 10);
  assert.equal(date.getDate(), 12);
  assert.equal(toGanttTasks(items, {})[0].text, "Old task");
});

test("Gantt links keep only visible endpoints and retain all relationship mappings", () => {
  const items = [{ id: "a" }, { id: "b" }] as Projection["items"];
  const dependencies = ["FS", "SS", "FF", "SF"].map((type) => ({
    id: type,
    predecessorId: "a",
    successorId: "b",
    type,
  }));
  dependencies.push({
    id: "off-page",
    predecessorId: "a",
    successorId: "missing",
    type: "FS",
  });
  const links = toGanttLinks(items, dependencies as Projection["dependencies"]);
  assert.deepEqual(
    links.map((link) => link.type),
    ["e2s", "s2s", "e2e", "s2e"],
  );
  assert.deepEqual(
    links.map((link) => link.id),
    ["FS", "SS", "FF", "SF"],
  );
});

test("Gantt preserves computed criticality and float instead of inferring from dates", () => {
  const items = [
    {
      id: "critical",
      kind: "task",
      currentTitle: "Driving work",
      earlyStart: "2026-11-12",
      earlyFinish: "2026-11-13",
      critical: true,
      totalFloatDays: 0,
    },
    {
      id: "flexible",
      kind: "task",
      currentTitle: "Flexible work",
      earlyStart: "2026-11-12",
      earlyFinish: "2026-11-13",
      critical: false,
      totalFloatDays: 4,
    },
  ] as Projection["items"];
  assert.deepEqual(
    toGanttTasks(items, {}).map(({ scheduleCritical, totalFloatDays }) => ({
      scheduleCritical,
      totalFloatDays,
    })),
    [
      { scheduleCritical: true, totalFloatDays: 0 },
      { scheduleCritical: false, totalFloatDays: 4 },
    ],
  );
});

test("Schedule rows nest tasks and checklists and collapse complete branches", () => {
  const items = [
    {
      id: "leaf",
      kind: "checklist",
      parentTaskId: "child",
      currentTitle: "Check installation",
    },
    {
      id: "child",
      kind: "task",
      parentTaskId: "root",
      currentTitle: "Install",
    },
    { id: "root", kind: "task", parentTaskId: null, currentTitle: "Fit out" },
    {
      id: "orphan",
      kind: "task",
      parentTaskId: "unloaded",
      currentTitle: "Other work",
    },
  ] as Projection["items"];
  assert.deepEqual(
    toScheduleRows(items, {}, new Set()).map(({ item, depth }) => [
      item.id,
      depth,
    ]),
    [
      ["root", 0],
      ["child", 1],
      ["leaf", 2],
      ["orphan", 0],
    ],
  );
  assert.deepEqual(
    toScheduleRows(items, {}, new Set(["root"])).map(({ item }) => item.id),
    ["root", "orphan"],
  );
  assert.deepEqual(
    toScheduleRows(items, {}, new Set(["root"]), "check installation").map(
      ({ item }) => item.id,
    ),
    ["root", "child", "leaf"],
  );
});

test("Schedule rows tolerate cyclic ancestry without duplicating work", () => {
  const items = [
    { id: "a", kind: "task", parentTaskId: "b", currentTitle: "A" },
    { id: "b", kind: "task", parentTaskId: "a", currentTitle: "B" },
  ] as Projection["items"];
  assert.equal(toScheduleRows(items, {}, new Set()).length, 2);
  assert.equal(toScheduleRows(items, {}, new Set(["a"])).length, 1);
});
