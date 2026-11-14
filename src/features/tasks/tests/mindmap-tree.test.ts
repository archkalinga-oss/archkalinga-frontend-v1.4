import assert from "node:assert/strict";
import test from "node:test";
import type { ChecklistItem, TaskSummary } from "../interfaces/task-types";
import { buildMindmapTree } from "../utils/mindmap-tree";

const tasks: TaskSummary[] = [
  { id: "parent", title: "Parent" },
  { id: "branch", title: "Branch", parentTaskId: "parent" },
];
const checklists = {
  first: {
    id: "first",
    title: "Branched checklist",
    linkedChildTaskId: "branch",
  } as ChecklistItem,
  nested: {
    id: "nested",
    title: "Nested checklist",
    linkedChildTaskId: null,
  } as ChecklistItem,
};
const ids = { parent: ["first"], branch: ["nested"] };

test("collapsed tasks hide all descendants", () => {
  const tree = buildMindmapTree(tasks, {}, ids, checklists, new Set());
  assert.deepEqual(
    tree.items.map((item) => item.id),
    ["task:parent"],
  );
});

test("a checklist controls its branch and the branch controls its own checklist", () => {
  const expanded = new Set(["task:parent"]);
  assert.deepEqual(
    buildMindmapTree(tasks, {}, ids, checklists, expanded).items.map(
      (item) => item.id,
    ),
    ["task:parent", "checklist:first"],
  );
  expanded.add("checklist:first");
  expanded.add("task:branch");
  const tree = buildMindmapTree(tasks, {}, ids, checklists, expanded);
  assert.deepEqual(
    tree.items.map((item) => item.id),
    ["task:parent", "checklist:first", "task:branch", "checklist:nested"],
  );
  assert.deepEqual(tree.links, [
    { source: "task:parent", target: "checklist:first" },
    { source: "checklist:first", target: "task:branch" },
    { source: "task:branch", target: "checklist:nested" },
  ]);
  expanded.delete("checklist:first");
  assert.equal(
    buildMindmapTree(tasks, {}, ids, checklists, expanded).items.length,
    2,
  );
});

test("unloaded tasks remain expandable and known empty tasks are leaves", () => {
  assert.equal(
    buildMindmapTree([tasks[0]], {}, {}, {}, new Set()).items[0].expandable,
    true,
  );
  assert.equal(
    buildMindmapTree([tasks[0]], {}, { parent: [] }, {}, new Set()).items[0]
      .expandable,
    false,
  );
});

test("cycles terminate without duplicating task nodes", () => {
  const cyclic = [{ ...tasks[0], parentTaskId: "branch" }, tasks[1]];
  const tree = buildMindmapTree(
    cyclic,
    {},
    {},
    {},
    new Set(["task:parent", "task:branch"]),
  );
  assert.equal(tree.items.length, 2);
  assert.equal(tree.links.length, 1);
});

test("all root tasks branch from one project node", () => {
  const tree = buildMindmapTree(
    [...tasks, { id: "other", title: "Another root" }],
    {},
    ids,
    checklists,
    new Set(["project:p"]),
    { id: "p", title: "Project name" },
  );
  assert.deepEqual(
    tree.items.map((item) => item.id),
    ["project:p", "task:parent", "task:other"],
  );
  assert.equal(tree.items[0].title, "Project name");
  assert.deepEqual(tree.links, [
    { source: "project:p", target: "task:parent" },
    { source: "project:p", target: "task:other" },
  ]);
});

test("the project can collapse every branch and remains visible without tasks", () => {
  const project = { id: "p", title: "Project" };
  const collapsed = buildMindmapTree(
    tasks,
    {},
    ids,
    checklists,
    new Set(),
    project,
  );
  assert.deepEqual(
    collapsed.items.map((item) => item.id),
    ["project:p"],
  );
  assert.equal(collapsed.links.length, 0);
  const empty = buildMindmapTree(
    [],
    {},
    {},
    {},
    new Set(["project:p"]),
    project,
  );
  assert.equal(empty.items[0].expandable, false);
});
