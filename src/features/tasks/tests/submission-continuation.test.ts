import test from "node:test";
import assert from "node:assert/strict";
import reducer from "../slices/task-slice";
import {
  loadChecklistHistory,
  loadSubmissionDetails,
} from "../thunks/task-management-thunks";
import { clearUserData } from "@/store/events";
import type { components } from "@/shared/api/schema";
const submission: components["schemas"]["ChecklistController_history"][number] =
  {
    id: "attempt",
    projectId: "project",
    checklistItemId: "item",
    attemptNumber: 1,
    outcome: "ACCEPTED",
    note: "",
    submittedByUserId: "assignee",
    decidedByUserId: "reviewer",
    decidedAt: "2026-11-16",
    decisionReason: "",
    createdAt: "2026-11-16",
    evidence: [],
    notes: [],
    evidencePage: { limit: 100, nextOffset: null },
    notesPage: { limit: 100, nextOffset: 100 },
  };
const args = { projectId: "project", itemId: "item" };
function initial() {
  return reducer(
    reducer(undefined, loadChecklistHistory.pending("history", args)),
    loadChecklistHistory.fulfilled([submission], "history", args),
  );
}
const continuation = {
  ...args,
  submissionId: "attempt",
  kind: "notes" as const,
  offset: 100,
};
const note = {
  id: "note",
  projectId: "project",
  submissionId: "attempt",
  noteId: "source",
  revisionNumber: 1,
  authorUserId: "reviewer",
  body: "The final observation",
  deleted: false,
  createdAt: "2026-11-16",
};
test("continuations remain inside the original attempt and exhaust correctly", () => {
  let state = initial();
  state = reducer(state, loadSubmissionDetails.pending("page", continuation));
  state = reducer(
    state,
    loadSubmissionDetails.fulfilled([note], "page", continuation),
  );
  assert.equal(state.history[0].notes[0].body, note.body);
  assert.equal(state.history[0].notesPage.nextOffset, null);
  assert.equal(state.history[0].outcome, "ACCEPTED");
});
test("failed and late continuation reads preserve existing history without crossing identities", () => {
  let state = initial();
  state = reducer(state, loadSubmissionDetails.pending("page", continuation));
  state = reducer(
    state,
    loadSubmissionDetails.rejected(new Error("network"), "page", continuation),
  );
  assert.equal(state.history.length, 1);
  assert.equal(state.submissionError, "network");
  state = reducer(state, clearUserData());
  state = reducer(
    state,
    loadSubmissionDetails.fulfilled([note], "page", continuation),
  );
  assert.equal(state.history.length, 0);
});
