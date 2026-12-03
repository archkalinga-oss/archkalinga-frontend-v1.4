import assert from "node:assert/strict";
import test from "node:test";
import {
  permittedRequestActions,
  requestRecovery,
  requestDraftChanged,
  type ChangeRequest,
} from "../utils/request-workflow";
import {
  requestActionLabels,
  requestStatusLabels,
} from "../enums/change-request";
test("request actions come exclusively from server capabilities", () => {
  const caps = Object.fromEntries(
    Object.keys(requestActionLabels).map((key) => [key, false]),
  ) as ChangeRequest["capabilities"];
  assert.deepEqual(permittedRequestActions({ capabilities: caps }), []);
  for (const action of Object.keys(
    requestActionLabels,
  ) as (keyof typeof caps)[]) {
    assert.deepEqual(
      permittedRequestActions({ capabilities: { ...caps, [action]: true } }),
      [action],
    );
  }
});
test("business statuses contain exactly the reportee workflow, without specialist decisions", () => {
  assert.deepEqual(Object.keys(requestStatusLabels), [
    "OPEN",
    "ESCALATED",
    "AWAITING_WORK",
    "RESOLUTION_PROPOSED",
    "RESOLVED",
    "CLOSED",
  ]);
  assert.equal(requestStatusLabels.CLOSED, "Closed without resolution");
  assert.equal("REVIEW" in requestActionLabels, false);
  assert.equal("ASSIGN_REVIEWER" in requestActionLabels, false);
});
test("revision, required-work and authority conflicts require refreshed-state review", () => {
  for (const code of [
    "STALE_REVISION",
    "REVISION_CONFLICT",
    "REQUEST_WORK_INCOMPLETE",
    "REQUEST_ACTION_FORBIDDEN",
    "AUTHORIZATION_CHANGED_RETRY",
    "IDEMPOTENCY_KEY_REUSED",
  ])
    assert.ok(requestRecovery(code), code);
  assert.equal(requestRecovery("HTTP_503"), undefined);
});

test("a live revision invalidates only nonempty unreviewed drafts, without changing their payload", () => {
  const draft = { reason: "My preserved explanation", revision: 3 };
  assert.equal(requestDraftChanged(draft.reason, draft.revision, 4), true);
  assert.equal(draft.reason, "My preserved explanation");
  assert.equal(requestDraftChanged(draft.reason, 4, 4), false);
  assert.equal(requestDraftChanged("", 3, 4), false);
});

test("authorization refresh retains only user-authored creation intent; logout/project switch clears it", async () => {
  const { default: reducer, saveRequestFormDraft } =
    await import("../slices/request-slice");
  const { clearAuthorizedViews, clearUserData, changeProject } =
    await import("@/store/events");
  const key = JSON.stringify(["user-a", "project", "task"]);
  const { emptyRequestFormDraft } = await import("../utils/request-form-draft");
  let state = reducer(
    undefined,
    saveRequestFormDraft({
      key,
      draft: {
        ...emptyRequestFormDraft,
        open: true,
        values: { ...emptyRequestFormDraft.values, title: "My unsent change" },
        intent: { json: "unchanged intent", key: "retry-key" },
      },
    }),
  );
  state = { ...state, detail: { id: "server-private-data" } as ChangeRequest };
  const refreshed = reducer(state, clearAuthorizedViews());
  assert.equal(refreshed.detail, undefined);
  assert.equal(refreshed.formDrafts[key].values.title, "My unsent change");
  assert.equal(refreshed.formDrafts[key].intent?.key, "retry-key");
  assert.equal(
    refreshed.formDrafts[JSON.stringify(["user-b", "project", "task"])],
    undefined,
  );
  assert.deepEqual(reducer(refreshed, clearUserData()).formDrafts, {});
  assert.deepEqual(reducer(refreshed, changeProject("other")).formDrafts, {});
});

test("request acceptance notifications describe a solution, not accepted task execution", async () => {
  const { notificationCategory, notificationTitle } =
    await import("@/features/collaboration/utils/notification-presentation");
  assert.equal(notificationCategory("CHANGE_REQUEST_ACCEPT"), "Change request");
  assert.equal(notificationCategory("CHECKLIST_ACCEPT"), "Work accepted");
  assert.equal(
    notificationTitle({
      kind: "CHANGE_REQUEST_ACCEPT",
      title: "CHANGE REQUEST ACCEPT",
    } as Parameters<typeof notificationTitle>[0]),
    "Solution accepted",
  );
});
