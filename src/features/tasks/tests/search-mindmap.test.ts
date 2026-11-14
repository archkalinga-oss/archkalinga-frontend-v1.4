import assert from "node:assert/strict";
import test from "node:test";
import type { ChecklistItem, TaskSummary } from "../interfaces/task-types";
import { buildMindmapTree } from "../utils/mindmap-tree";
import { searchMindmap } from "../utils/search-mindmap";

const tasks: TaskSummary[] = [{ id: "root", title: "Architecture" }];
const entities = {
  root: { ...tasks[0], children: [{ id: "branch", title: "Café design" }] },
  branch: { id: "branch", title: "Café design", children: [] },
};
const checklists = {
  branchLink: {
    id: "branchLink",
    title: "Design delegation",
    linkedChildTaskId: "branch",
  } as ChecklistItem,
  nested: {
    id: "nested",
    title: "Review final drawings",
    linkedChildTaskId: null,
  } as ChecklistItem,
};
const ids = { root: ["branchLink"], branch: ["nested"] };
const project = { id: "p", title: "Architecture project" };
const allExpanded = new Set([
  "project:p",
  "task:root",
  "checklist:branchLink",
  "task:branch",
]);
const fullTree = buildMindmapTree(
  tasks,
  entities,
  ids,
  checklists,
  allExpanded,
  project,
);

test("finding a nested checklist reveals its actual branch path without expanding other nodes", () => {
  const [result] = searchMindmap(fullTree, "final drawings");
  assert.equal(result.item.id, "checklist:nested");
  assert.deepEqual(
    result.path.map((item) => item.id),
    [
      "project:p",
      "task:root",
      "checklist:branchLink",
      "task:branch",
      "checklist:nested",
    ],
  );
  const expanded = new Set(result.path.slice(0, -1).map((item) => item.id));
  const visible = buildMindmapTree(
    tasks,
    entities,
    ids,
    checklists,
    expanded,
    project,
  );
  assert.ok(visible.items.some((item) => item.id === result.item.id));
  assert.equal(expanded.has(result.item.id), false);
});

test("search handles capitalization, accents, whitespace and unordered terms", () => {
  assert.equal(
    searchMindmap(fullTree, " CAFE  DESIGN ")[0].item.id,
    "task:branch",
  );
  assert.equal(
    searchMindmap(fullTree, "drawings review")[0].item.id,
    "checklist:nested",
  );
  assert.deepEqual(searchMindmap(fullTree, "  "), []);
  assert.deepEqual(searchMindmap(fullTree, "missing"), []);
  assert.equal(searchMindmap(fullTree, "Architecture").length, 1);
});

test("duplicate titles retain distinct nodes and paths", () => {
  const tree = buildMindmapTree(
    [
      { id: "a", title: "Review" },
      { id: "b", title: "Review" },
    ],
    {},
    {},
    {},
    new Set(["project:p"]),
    project,
  );
  const results = searchMindmap(tree, "review");
  assert.deepEqual(
    results.map((result) => result.item.id),
    ["task:a", "task:b"],
  );
  assert.deepEqual(
    results[1].path.map((item) => item.id),
    ["project:p", "task:b"],
  );
});
