import test from "node:test";
import assert from "node:assert/strict";
import {
  notificationTarget,
  type InboxNotification,
} from "@/features/collaboration/utils/notification-presentation";
import reducer from "../slices/assignment-slice";
import { loadAssignmentOffer } from "../thunks/assignment-thunks";
import { clearUserData, clearAuthorizedViews } from "@/store/events";

const base: Omit<InboxNotification, "destination"> = {
  id: "notification",
  userId: "person",
  sourceEventId: "event",
  kind: "TASK_ASSIGNMENT_REQUESTED",
  projectId: "project",
  taskId: "task",
  title: "Offer",
  body: "",
  readAt: null,
  dismissedAt: null,
  createdAt: "2026-11-16",
};
test("offers use recipient context and checklist notices preserve exact submission identity", () => {
  assert.equal(
    notificationTarget({
      ...base,
      destination: {
        kind: "ASSIGNMENT_OFFER",
        projectId: "project",
        taskId: "task",
        id: "offer",
      },
    })?.href,
    "/notifications/assignments/project/offer",
  );
  assert.equal(
    notificationTarget({
      ...base,
      kind: "CHECKLIST_SUBMIT",
      destination: {
        kind: "CHECKLIST",
        projectId: "project",
        taskId: "task",
        id: "checklist",
        submissionId: "submission",
      },
    })?.href,
    "/projects/project/tasks/task/checklists/checklist?submission=submission",
  );
});
test("a late offer response cannot repopulate recipient context after signing out", () => {
  const arg = { projectId: "project", assignmentId: "offer" };
  let state = reducer(undefined, loadAssignmentOffer.pending("request", arg));
  state = reducer(state, clearUserData());
  state = reducer(
    state,
    loadAssignmentOffer.fulfilled(
      {
        id: "offer",
        revision: 1,
        status: "PENDING",
        decidedAt: null,
        taskId: "task",
        title: "Offer",
        projectId: "project",
        projectName: "Project",
        workspaceId: "workspace",
        workspaceName: "Workspace",
        canDecide: true,
      },
      "request",
      arg,
    ),
  );
  assert.deepEqual(state.offers, {});
});

test("authorization refresh increments the offer generation so mounted recipients can refetch", () => {
  const pending = reducer(
    undefined,
    loadAssignmentOffer.pending("old", {
      projectId: "project",
      assignmentId: "offer",
    }),
  );
  const refreshed = reducer(pending, clearAuthorizedViews());
  assert.equal(refreshed.generation, pending.generation + 1);
  assert.deepEqual(refreshed.offers, {});
});
