import test from "node:test";
import assert from "node:assert/strict";
import reducer from "../slices/document-slice";
import { loadDocumentHistory } from "../thunks/document-thunks";
import { clearAuthorizedViews } from "@/store/events";
import type { components } from "@/shared/api/schema";
const first: components["schemas"]["DocumentsController_history"] = {
  document: {
    id: "doc",
    projectId: "project",
    taskId: "task",
    checklistItemId: null,
    createdByUserId: "author",
    revision: 1,
    createdAt: "2026-11-16",
    updatedAt: "2026-11-16",
    deletedAt: null,
    kind: "STARTER",
    currentRevisionId: null,
    sourceDocumentId: null,
  },
  versions: [],
  revisions: [],
  currentVersion: null,
  offset: 0,
  limit: 100,
  versionsPage: { offset: 30, limit: 30, nextOffset: null },
  revisionsPage: { offset: 0, limit: 30, nextOffset: 30 },
};
const arg = { projectId: "project", id: "doc" };
function loaded() {
  return reducer(
    reducer(undefined, loadDocumentHistory.pending("first", arg)),
    loadDocumentHistory.fulfilled(first, "first", arg),
  );
}
test("paging failure retains the visible history and its independent offsets", () => {
  let state = loaded();
  const next = { ...arg, versionsOffset: 30, revisionsOffset: 30 };
  state = reducer(state, loadDocumentHistory.pending("next", next));
  assert.deepEqual(state.history, first);
  assert.equal(state.historyLoading, true);
  state = reducer(
    state,
    loadDocumentHistory.rejected(new Error("network"), "next", next),
  );
  assert.deepEqual(state.history, first);
  assert.equal(state.historyLoading, false);
  assert.equal(state.historyError, "network");
});
test("another document never displays the previous document's records", () => {
  const state = reducer(
    loaded(),
    loadDocumentHistory.pending("other", { ...arg, id: "other" }),
  );
  assert.equal(state.history, undefined);
});
test("an authorization refresh cannot be undone by a late history response", () => {
  let state = reducer(loaded(), loadDocumentHistory.pending("next", arg));
  state = reducer(state, clearAuthorizedViews());
  state = reducer(state, loadDocumentHistory.fulfilled(first, "next", arg));
  assert.equal(state.history, undefined);
});
