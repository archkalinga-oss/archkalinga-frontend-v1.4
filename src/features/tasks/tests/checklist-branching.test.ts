import assert from "node:assert/strict";
import test from "node:test";
import { checklistBranchDisabledReason } from "../utils/checklist-branching";

test("open checklist permits branching for an accepted assignee", () => {
  for (const stage of ["TODO", "IN_PROGRESS"])
    assert.equal(
      checklistBranchDisabledReason({ stage, canExecute: true }),
      undefined,
    );
});

test("branching distinguishes status restrictions from assignment permission", () => {
  assert.match(
    checklistBranchDisabledReason({ stage: "DONE", canExecute: true })!,
    /Reopen this completed checklist/,
  );
  assert.match(
    checklistBranchDisabledReason({ stage: "IN_REVIEW", canExecute: true })!,
    /in review/,
  );
  assert.match(
    checklistBranchDisabledReason({ stage: "TODO", canExecute: false })!,
    /Only an accepted assignee/,
  );
  const combined = checklistBranchDisabledReason({
    stage: "DONE",
    canExecute: false,
  })!;
  assert.match(combined, /Reopen/);
  assert.match(combined, /accepted assignee/);
});

test("already branched and pending actions explain why branching is unavailable", () => {
  assert.match(
    checklistBranchDisabledReason({
      linkedChildTaskId: "child",
      canExecute: true,
    })!,
    /already has a child task/,
  );
  assert.match(
    checklistBranchDisabledReason({ canExecute: true, busy: true })!,
    /current action/,
  );
});
