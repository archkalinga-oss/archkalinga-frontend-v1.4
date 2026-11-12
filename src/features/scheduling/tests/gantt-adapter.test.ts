import assert from "node:assert/strict";
import test from "node:test";
import type { ScheduleState } from "../interfaces/schedule-state";
import {
  parseLocalDate,
  toGanttLinks,
  toGanttTasks,
} from "../utils/gantt-adapter";
type Projection = NonNullable<ScheduleState["projection"]>;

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
