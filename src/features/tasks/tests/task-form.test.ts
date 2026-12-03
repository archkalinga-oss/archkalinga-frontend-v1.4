import { createTransport } from "@/shared/api/client";
import { configureStore } from "@reduxjs/toolkit";
import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import {
  buildTaskEditPayload,
  createTaskDraftFromSnapshot,
  type TaskFormSnapshot,
} from "../api/task-form-adapter";
import { loadTaskDetailSummary } from "../thunks/task-detail-summary-thunks";
import { loadTaskForm, saveTaskForm } from "../thunks/task-thunks";
const snapshot: TaskFormSnapshot = {
  taskId: "task",
  relatedChangeRequestId: null,
  requiredForResolution: false,
  expectedRevision: 7,
  branchFrom: { checklistItemId: "source", expectedRevision: 4 },
  task: {
    title: "Drawing",
    description: { type: "doc", content: [] },
    parentTaskId: "parent",
    rank: 0,
    assigneeUserIds: ["selected-user"],
    reporteeMembershipId: "owner",
    taskTypeId: null,
    priorityId: null,
    severityId: null,
    labelIds: ["label"],
    earliestStartDate: null,
    manualStartDate: null,
    manualFinishDate: null,
  },
  checklists: [
    {
      id: "accepted",
      expectedRevision: 3,
      localId: "accepted",
      title: "Accepted work",
      description: "",
      earliestStartDate: null,
      manualStartDate: null,
      manualFinishDate: null,
      deliverables: [
        {
          id: "evidence",
          expectedRevision: 2,
          name: "Reviewed definition",
          description: "",
        },
      ],
    },
  ],
  starterDocuments: [
    { id: "document", expectedRevision: 5, name: "Brief", description: "" },
  ],
  dependencies: [],
  taskDependencies: [
    { predecessorTaskId: "predecessor", type: "FS", lagDays: 0 },
  ],
};
test("unchanged complete form omits every mutable section and preserves branch revision", () => {
  const draft = createTaskDraftFromSnapshot(snapshot);
  draft.idempotencyKey = "stable-save";
  assert.deepEqual(buildTaskEditPayload(snapshot, draft), {
    idempotencyKey: "stable-save",
    expectedRevision: 7,
    branchFrom: snapshot.branchFrom,
  });
  draft.task.title = "Changed title";
  assert.equal("parentTaskId" in draft.task, false);
  draft.branchFrom = {
    checklistItemId: "illegal source",
    expectedRevision: 99,
  };
  const body = buildTaskEditPayload(snapshot, draft);
  assert.deepEqual(body.task, { title: "Changed title" });
  assert.deepEqual(body.branchFrom, snapshot.branchFrom);
  assert.equal("taskId" in body, false);
  assert.equal(snapshot.task.title, "Drawing");
});
test("adding checklist work retains accepted definitions by identity without rewriting them", () => {
  const draft = createTaskDraftFromSnapshot(snapshot);
  draft.checklists.push({
    localId: "new-stable-id",
    title: "New work",
    description: "",
    deliverables: [],
  });
  const body = buildTaskEditPayload(snapshot, draft);
  assert.deepEqual(body.checklists?.[0], {
    id: "accepted",
    expectedRevision: 3,
    localId: "accepted",
  });
  assert.equal(body.checklists?.[1].localId, "new-stable-id");
  assert.equal(body.starterDocuments, undefined);
  assert.equal(body.taskDependencies, undefined);
});
test("edits to retained definitions omit unchanged evidence and preserve revisions", () => {
  const draft = createTaskDraftFromSnapshot(snapshot);
  draft.checklists[0].title = "New definition title";
  draft.starterDocuments[0].name = "New brief name";
  const body = buildTaskEditPayload(snapshot, draft);
  assert.deepEqual(body.checklists, [
    {
      id: "accepted",
      expectedRevision: 3,
      localId: "accepted",
      title: "New definition title",
    },
  ]);
  assert.deepEqual(body.starterDocuments, [
    { id: "document", expectedRevision: 5, name: "New brief name" },
  ]);
});
test("intentional clears stay distinct from omission and incoming dependencies stay separate", () => {
  const draft = createTaskDraftFromSnapshot(snapshot);
  draft.starterDocuments = [];
  draft.taskDependencies = [];
  draft.task.labelIds = [];
  draft.task.manualStartDate = "2026-11-10";
  const body = buildTaskEditPayload(snapshot, draft);
  assert.deepEqual(body.starterDocuments, []);
  assert.deepEqual(body.taskDependencies, []);
  assert.equal(body.dependencies, undefined);
  assert.deepEqual(body.task, { labelIds: [], manualStartDate: "2026-11-10" });
});
test("unsupported scalar clearing fails instead of silently omitting changed intent", () => {
  const withDuration = structuredClone(snapshot);
  withDuration.task.durationDays = 4;
  const draft = createTaskDraftFromSnapshot(withDuration);
  draft.task.durationDays = undefined;
  assert.throws(
    () => buildTaskEditPayload(withDuration, draft),
    /cannot be cleared/,
  );
});
function makeSubmissionStore(context: TestContext, fetcher: typeof fetch) {
  context.mock.method(globalThis, "fetch", fetcher);
  return configureStore({
    reducer: (state = {}) => state,
    middleware: (defaults) =>
      defaults({
        thunk: { extraArgument: createTransport("https://api.test") },
      }),
  });
}
test("edit retries use the canonical multipart endpoint and identical payload/file bytes", async (context) => {
  const requests: Request[] = [];
  const store = makeSubmissionStore(context, async (input) => {
    requests.push(input as Request);
    return Response.json({
      receipt: { taskId: "task", runId: "run" },
      current: {},
      replayed: requests.length > 1,
    });
  });
  const draft = createTaskDraftFromSnapshot(snapshot);
  draft.idempotencyKey = "one-intended-save";
  draft.starterDocuments.push({
    mode: "UPLOAD",
    name: "Drawing",
    description: "",
    fileKey: "new-file",
  });
  const arg = {
    projectId: "project",
    taskId: "task",
    body: buildTaskEditPayload(snapshot, draft),
    files: { "new-file": new File(["original bytes"], "drawing.txt") },
  };
  await store.dispatch(saveTaskForm(arg)).unwrap();
  await store.dispatch(saveTaskForm(arg)).unwrap();
  assert.equal(requests.length, 2);
  for (const request of requests) {
    assert.equal(request.method, "PATCH");
    assert.equal(
      new URL(request.url).pathname,
      "/projects/project/task-submissions/task",
    );
    assert.match(
      request.headers.get("content-type") ?? "",
      /multipart\/form-data; boundary=/,
    );
    const form = await request.formData();
    assert.deepEqual(
      JSON.parse(String(form.get("payload"))),
      JSON.parse(JSON.stringify(arg.body)),
    );
    assert.equal(await (form.get("new-file") as File).text(), "original bytes");
  }
});
test("conflicts, access loss and uncertain outcomes remain distinguishable after Redux serialization", async (context) => {
  for (const [status, expected] of [
    [409, "CONFLICT:REVISION_MISMATCH"],
    [403, "ACCESS_LOST"],
    [503, "UNCERTAIN"],
  ] as const) {
    const store = makeSubmissionStore(context, async () =>
      Response.json({ error: { code: "REVISION_MISMATCH" } }, { status }),
    );
    const action = await store.dispatch(
      saveTaskForm({
        projectId: "project",
        taskId: "task",
        body: { expectedRevision: 7, idempotencyKey: "stable-save" },
        files: {},
      }),
    );
    assert.ok(saveTaskForm.rejected.match(action));
    assert.equal(action.error.code, expected);
  }
});
test("an unauthorized form read rejects instead of hydrating empty collections", async (context) => {
  const store = makeSubmissionStore(context, async () =>
    Response.json({ error: { code: "FORBIDDEN" } }, { status: 403 }),
  );
  const action = await store.dispatch(
    loadTaskForm({ projectId: "project", taskId: "task" }),
  );
  assert.ok(loadTaskForm.rejected.match(action));
  assert.equal(action.error.code, "ACCESS_LOST");
});

test("current task facts fetch the latest backend schedule without a cached run identifier", async (context) => {
  const requests: Request[] = [];
  const store = makeSubmissionStore(context, async (input) => {
    const request = input as Request;
    requests.push(request);
    return Response.json(
      new URL(request.url).pathname.includes("/schedule/")
        ? null
        : { items: [], hasMore: false },
    );
  });
  await store
    .dispatch(loadTaskDetailSummary({ projectId: "project", taskId: "task" }))
    .unwrap();
  const schedule = requests.find(
    (request) =>
      new URL(request.url).pathname ===
      "/projects/project/schedule/items/task/task",
  );
  assert.ok(schedule);
  assert.equal(new URL(schedule.url).searchParams.has("runId"), false);
});

test("workflow messages explain the next person’s action and keep acceptance distinct from submission", async () => {
  const { checklistActionMessage } =
    await import("../utils/checklist-workflow");
  assert.match(
    checklistActionMessage("SUBMIT"),
    /reportee can now accept.*request changes/,
  );
  assert.doesNotMatch(checklistActionMessage("SUBMIT"), /complete/);
  assert.match(checklistActionMessage("ACCEPT"), /checklist is complete/);
  assert.match(checklistActionMessage("REJECT"), /feedback.*resubmit/);
  assert.match(checklistActionMessage("REOPEN"), /evidence remain in history/);
});

test("workflow and file errors explain recovery without exposing internal diagnostic codes", async () => {
  const { userMessage } = await import("@/shared/lib/user-message");
  const cases = [
    ["CURRENT_REPORTEE_REQUIRED", /owning reportee/],
    [
      "EXPLICIT_REVIEW_RESOLUTION_REQUIRED",
      /Accept and mark done or Request changes/,
    ],
    ["BRANCHED_SOURCE_NOT_EXECUTABLE", /linked child task/],
    ["BRANCH_CHECKLIST_REQUIRED", /at least one checklist/],
    ["ATTACHMENT_UNAVAILABLE", /version history/],
    ["DEPENDENCY_CYCLE", /circular dependency/],
    ["DATABASE_BUSY", /retry the same action/],
    ["Failed to fetch", /Check your connection/],
    ["VALIDATION_FAILED · task.durationDays: invalid", /whole-number duration/],
  ] as const;
  for (const [code, explanation] of cases) {
    const message = userMessage(code);
    assert.match(message, explanation);
    assert.doesNotMatch(message, /HTTP_|pkid|stack|_REQUIRED|_UNAVAILABLE/);
  }
});

test("temporary session restoration failure preserves credentials and offers retry instead of sign-in", async () => {
  const { restoreSession } =
    await import("@/features/identity/thunks/identity-thunks");
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { ApiError } = await import("@/shared/api/client");
  let clears = 0;
  const store = configureStore({
    reducer: identity,
    middleware: (defaults) =>
      defaults({
        thunk: {
          extraArgument: {
            ...createTransport("https://api.test"),
            refresh: async () => {
              throw new ApiError(429, "TOO_MANY_AUTH_REQUESTS");
            },
            clear: () => {
              clears++;
            },
          },
        },
      }),
  });
  await store.dispatch(restoreSession());
  assert.equal(store.getState().status, "unavailable");
  assert.equal(clears, 0);
});

test("assignment edits use user identities, preserve omitted selections, and serialize explicit removal", () => {
  const draft = createTaskDraftFromSnapshot(snapshot);
  assert.deepEqual(draft.task.assigneeUserIds, ["selected-user"]);
  assert.equal("assigneeMembershipIds" in draft.task, false);
  assert.equal(buildTaskEditPayload(snapshot, draft).task, undefined);
  draft.task.assigneeUserIds = [];
  assert.deepEqual(buildTaskEditPayload(snapshot, draft).task, {
    assigneeUserIds: [],
  });
  draft.task.assigneeUserIds = ["new-user"];
  assert.deepEqual(buildTaskEditPayload(snapshot, draft).task, {
    assigneeUserIds: ["new-user"],
  });
});

test("an editing session follows resource identity, preserving refreshed revisions", async () => {
  const { taskFormSessionKey } = await import("../utils/task-form-session");
  const resource = {
    projectId: "project",
    taskId: "task",
    initialTitle: "Old title",
    branchFrom: { checklistItemId: "source", expectedRevision: 1 },
  };
  const refreshed = {
    ...resource,
    initialTitle: "New title",
    branchFrom: { ...resource.branchFrom, expectedRevision: 2 },
  };
  assert.equal(taskFormSessionKey(resource), taskFormSessionKey(refreshed));
  assert.notEqual(
    taskFormSessionKey(resource),
    taskFormSessionKey({ ...resource, taskId: "another-task" }),
  );
  assert.notEqual(
    taskFormSessionKey(resource),
    taskFormSessionKey({ ...resource, projectId: "another-project" }),
  );
});

test("submission ownership preserves identical retries and isolates prepared data", async () => {
  const { prepareTaskFormRequest } = await import("../utils/task-form-request");
  const input = createTaskDraftFromSnapshot(snapshot);
  const file = new File(["drawing"], "drawing.txt");
  const files = [{ fileKey: "drawing", file }];
  const first = prepareTaskFormRequest(undefined, input, files);
  const retry = prepareTaskFormRequest(first, input, files);
  assert.equal(first, retry);
  assert.equal(input.idempotencyKey, "");
  input.task.title = "Changed";
  assert.equal((first.input as typeof input).task.title, "Drawing");
  const changed = prepareTaskFormRequest(first, input, files);
  assert.notEqual(changed.input.idempotencyKey, first.input.idempotencyKey);
  const replacedFile = prepareTaskFormRequest(changed, input, [
    { fileKey: "drawing", file: new File(["replacement"], "drawing.txt") },
  ]);
  assert.notEqual(
    replacedFile.input.idempotencyKey,
    changed.input.idempotencyKey,
  );
});

test("dirty checking compares editable collections while ignoring transport identity", async () => {
  const { hasTaskDraftChanges } = await import("../api/task-form-adapter");
  const taskDraft = createTaskDraftFromSnapshot(snapshot);
  assert.equal(hasTaskDraftChanges(snapshot, taskDraft), false);
  taskDraft.idempotencyKey = "transport-only";
  assert.equal(hasTaskDraftChanges(snapshot, taskDraft), false);
  taskDraft.checklists[0].title = "Unsaved checklist change";
  assert.equal(hasTaskDraftChanges(snapshot, taskDraft), true);
  assert.equal(snapshot.checklists[0].title, "Accepted work");
});

test("request links hydrate for display but an ordinary edit cannot replace immutable linkage", () => {
  const linked = {
    ...snapshot,
    relatedChangeRequestId: "request",
    requiredForResolution: true,
  };
  const draft = createTaskDraftFromSnapshot(linked);
  assert.equal(draft.relatedChangeRequestId, "request");
  assert.equal(draft.requiredForResolution, true);
  const edit = buildTaskEditPayload(linked, draft);
  assert.equal("relatedChangeRequestId" in edit, false);
  assert.equal("requiredForResolution" in edit, false);
});
