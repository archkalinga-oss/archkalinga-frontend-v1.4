import assert from "node:assert/strict";
import test from "node:test";
import reducer from "../slices/task-slice";
import { saveTaskForm } from "../thunks/task-thunks";

const request = {
  projectId: "project",
  taskId: "task",
  body: { idempotencyKey: "handoff", expectedRevision: 7 },
  files: {},
};
const receipt = {
  receipt: { taskId: "task", runId: "run" },
  current: null,
  replayed: false,
};

test("a committed handoff without readable details completes without hydrating a null task", () => {
  const pending = reducer(undefined, saveTaskForm.pending("handoff", request));
  const saved = reducer(
    pending,
    saveTaskForm.fulfilled(receipt, "handoff", request),
  );
  assert.equal(saved.saving, false);
  assert.equal(saved.error, undefined);
  assert.equal(saved.version, pending.version + 1);
  assert.deepEqual(saved.entities, {});
  assert.deepEqual(saved.checklists, {});
});

test("a late handoff receipt cannot finish another form's pending save", () => {
  const first = reducer(undefined, saveTaskForm.pending("first", request));
  const next = reducer(first, saveTaskForm.pending("next", request));
  const stale = reducer(
    next,
    saveTaskForm.fulfilled(receipt, "first", request),
  );
  assert.equal(stale.saving, true);
  assert.equal(stale.mutationRequest, "next");
  assert.equal(stale.version, next.version);
});
