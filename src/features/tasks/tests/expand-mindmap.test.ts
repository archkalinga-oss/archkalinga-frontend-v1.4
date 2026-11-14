import assert from "node:assert/strict";
import test from "node:test";
import { expandMindmap } from "../utils/expand-mindmap";
import { buildMindmapTree } from "../utils/mindmap-tree";
import type { ChecklistItem } from "../interfaces/task-types";

test("expand all discovers nested branch tasks, subtasks and their checklists once", async () => {
  const data: Record<
    string,
    {
      children: { id: string }[];
      checklist: { id: string; linkedChildTaskId: string | null }[];
    }
  > = {
    root: {
      children: [{ id: "branch" }, { id: "subtask" }],
      checklist: [{ id: "first", linkedChildTaskId: "branch" }],
    },
    branch: {
      children: [],
      checklist: [{ id: "nested", linkedChildTaskId: "deep" }],
    },
    deep: {
      children: [{ id: "root" }],
      checklist: [{ id: "last", linkedChildTaskId: null }],
    },
    subtask: { children: [], checklist: [] },
  };
  const calls: string[] = [];
  const result = await expandMindmap(
    "p",
    ["root", "branch"],
    async (id) => {
      calls.push(id);
      return data[id as keyof typeof data];
    },
    new AbortController().signal,
  );
  assert.equal(calls.length, 4);
  assert.equal(new Set(calls).size, 4);
  assert.deepEqual(result.failed, []);
  assert.deepEqual(
    [...result.expanded].sort(),
    [
      "project:p",
      "task:root",
      "task:branch",
      "task:deep",
      "task:subtask",
      "checklist:first",
      "checklist:nested",
      "checklist:last",
    ].sort(),
  );
  const entities = Object.fromEntries(
    Object.entries(data).map(([id, task]) => [
      id,
      {
        id,
        title: id,
        children: task.children.map((child) => ({ ...child, title: child.id })),
      },
    ]),
  );
  const checklistIds = Object.fromEntries(
    Object.entries(data).map(([id, task]) => [
      id,
      task.checklist.map((item) => item.id),
    ]),
  );
  const checklists = Object.fromEntries(
    Object.values(data)
      .flatMap((task) => task.checklist)
      .map((item) => [item.id, { ...item, title: item.id } as ChecklistItem]),
  );
  const tree = buildMindmapTree(
    [{ id: "root", title: "root" }],
    entities,
    checklistIds,
    checklists,
    result.expanded,
    { id: "p", title: "Project" },
  );
  assert.equal(tree.items.length, 8);
  assert.equal(tree.links.length, 7);
});

test("a failed task does not prevent other branches from expanding", async () => {
  const result = await expandMindmap(
    "p",
    ["failed", "ok"],
    async (id) => {
      if (id === "failed") throw new Error("Unavailable");
      return {
        children: [],
        checklist: [{ id: "check", linkedChildTaskId: null }],
      };
    },
    new AbortController().signal,
  );
  assert.deepEqual(result.failed, ["failed"]);
  assert.ok(result.expanded.has("checklist:check"));
});

test("cancellation stops discovery of deeper tasks", async () => {
  const controller = new AbortController();
  const calls: string[] = [];
  await expandMindmap(
    "p",
    ["root"],
    async (id) => {
      calls.push(id);
      controller.abort();
      return { children: [{ id: "child" }], checklist: [] };
    },
    controller.signal,
  );
  assert.deepEqual(calls, ["root"]);
});
