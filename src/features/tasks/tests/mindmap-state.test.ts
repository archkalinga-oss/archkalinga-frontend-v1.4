import assert from "node:assert/strict";
import test from "node:test";
import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import reducer, {
  initialTaskState,
  setMindmapExpanded,
} from "../slices/task-slice";

const projectId = "first";
const nodeIds = [
  "project:first",
  "task:root",
  "checklist:branch",
  "task:child",
];
const save = (ids: string[] = nodeIds) =>
  setMindmapExpanded({ projectId, nodeIds: ids });

test("expansion preferences survive project and workspace switches while task data resets", () => {
  let state = reducer(undefined, save());
  state = {
    ...state,
    entities: { root: { id: "root", title: "Task" } },
    taskChecklistIds: { root: [] },
  };
  state = reducer(state, changeProject("second"));
  assert.deepEqual(state.mindmapExpandedByProject.first, nodeIds);
  assert.deepEqual(state.entities, {});
  assert.deepEqual(state.taskChecklistIds, {});
  state = reducer(
    state,
    setMindmapExpanded({
      projectId: "second",
      nodeIds: ["project:second", "task:other"],
    }),
  );
  state = reducer(state, changeWorkspace("another-workspace"));
  state = reducer(state, changeProject("first"));
  assert.deepEqual(state.mindmapExpandedByProject.first, nodeIds);
  assert.deepEqual(state.mindmapExpandedByProject.second, [
    "project:second",
    "task:other",
  ]);
});

test("collapse all is remembered as an empty preference instead of the default expansion", () => {
  const state = reducer(
    reducer(reducer(undefined, save()), save([])),
    changeProject("second"),
  );
  assert.deepEqual(state.mindmapExpandedByProject.first, []);
  assert.equal(state.mindmapExpandedByProject.second, undefined);
});

test("hidden descendant expansion state is retained when a parent collapses", () => {
  const collapsed = nodeIds.filter((id) => id !== "task:root");
  const state = reducer(
    reducer(undefined, save(collapsed)),
    changeProject("second"),
  );
  assert.deepEqual(state.mindmapExpandedByProject.first, collapsed);
  assert.ok(state.mindmapExpandedByProject.first.includes("task:child"));
});

test("authorized data refresh preserves view preferences while dropping cached data", () => {
  const state = reducer(
    {
      ...reducer(undefined, save()),
      entities: { root: { id: "root", title: "Task" } },
    },
    clearAuthorizedViews(),
  );
  assert.deepEqual(state.entities, {});
  assert.deepEqual(state.mindmapExpandedByProject.first, nodeIds);
});

test("sign-out clears every project's expansion preferences", () => {
  const state = reducer(reducer(undefined, save()), clearUserData());
  assert.deepEqual(state, initialTaskState);
  assert.deepEqual(state.mindmapExpandedByProject, {});
});

test("stored preferences are serializable, deduplicated, and isolated between stores", () => {
  const a = reducer(undefined, save([...nodeIds, "task:root"]));
  const b = reducer(undefined, { type: "init" });
  assert.deepEqual(a.mindmapExpandedByProject.first, nodeIds);
  assert.deepEqual(
    JSON.parse(JSON.stringify(a.mindmapExpandedByProject)),
    a.mindmapExpandedByProject,
  );
  assert.deepEqual(b.mindmapExpandedByProject, {});
});
