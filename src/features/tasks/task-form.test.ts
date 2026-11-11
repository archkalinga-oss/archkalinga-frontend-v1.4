import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import {
  hydrateTaskForm,
  serializeTaskEdit,
  type TaskFormSnapshot,
} from "./api/task-form-adapter";
import { loadDetailFacts } from "./task-detail/detailFacts";
import { saveTaskForm, loadTaskForm } from "./taskThunks";
import { createTransport } from "@/shared/api/client";
const snapshot: TaskFormSnapshot = {
  taskId: "task",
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
  const draft = hydrateTaskForm(snapshot);
  draft.idempotencyKey = "stable-save";
  assert.deepEqual(serializeTaskEdit(snapshot, draft), {
    idempotencyKey: "stable-save",
    expectedRevision: 7,
    branchFrom: snapshot.branchFrom,
  });
  draft.task.title = "Changed title";
  draft.task.parentTaskId = "illegal move";
  draft.branchFrom = {
    checklistItemId: "illegal source",
    expectedRevision: 99,
  };
  const body = serializeTaskEdit(snapshot, draft);
  assert.deepEqual(body.task, { title: "Changed title" });
  assert.deepEqual(body.branchFrom, snapshot.branchFrom);
  assert.equal("taskId" in body, false);
  assert.equal(snapshot.task.title, "Drawing");
});
test("adding checklist work retains accepted definitions by identity without rewriting them", () => {
  const draft = hydrateTaskForm(snapshot);
  draft.checklists.push({
    localId: "new-stable-id",
    title: "New work",
    description: "",
    deliverables: [],
  });
  const body = serializeTaskEdit(snapshot, draft);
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
  const draft = hydrateTaskForm(snapshot);
  draft.checklists[0].title = "New definition title";
  draft.starterDocuments[0].name = "New brief name";
  const body = serializeTaskEdit(snapshot, draft);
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
  const draft = hydrateTaskForm(snapshot);
  draft.starterDocuments = [];
  draft.taskDependencies = [];
  draft.task.labelIds = [];
  draft.task.manualStartDate = "2026-11-10";
  const body = serializeTaskEdit(snapshot, draft);
  assert.deepEqual(body.starterDocuments, []);
  assert.deepEqual(body.taskDependencies, []);
  assert.equal(body.dependencies, undefined);
  assert.deepEqual(body.task, { labelIds: [], manualStartDate: "2026-11-10" });
});
test("unsupported scalar clearing fails instead of silently omitting changed intent", () => {
  const withDuration = structuredClone(snapshot);
  withDuration.task.durationDays = 4;
  const draft = hydrateTaskForm(withDuration);
  draft.task.durationDays = undefined;
  assert.throws(
    () => serializeTaskEdit(withDuration, draft),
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
  const draft = hydrateTaskForm(snapshot);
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
    body: serializeTaskEdit(snapshot, draft),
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
    .dispatch(loadDetailFacts({ projectId: "project", taskId: "task" }))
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
  const { checklistActionMessage } = await import("./checklist-workflow");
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
  const { restoreSession } = await import("@/features/identity/identityThunks");
  const { default: identity } =
    await import("@/features/identity/identitySlice");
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
  const draft = hydrateTaskForm(snapshot);
  assert.deepEqual(draft.task.assigneeUserIds, ["selected-user"]);
  assert.equal("assigneeMembershipIds" in draft.task, false);
  assert.equal(serializeTaskEdit(snapshot, draft).task, undefined);
  draft.task.assigneeUserIds = [];
  assert.deepEqual(serializeTaskEdit(snapshot, draft).task, {
    assigneeUserIds: [],
  });
  draft.task.assigneeUserIds = ["new-user"];
  assert.deepEqual(serializeTaskEdit(snapshot, draft).task, {
    assigneeUserIds: ["new-user"],
  });
});
