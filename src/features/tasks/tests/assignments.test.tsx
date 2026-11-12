import { NotificationRow } from "@/features/collaboration/components/notification-row";
import {
  notificationTarget,
  type InboxNotification,
} from "@/features/collaboration/utils/notification-presentation";
import { createTransport } from "@/shared/api/client";
import { changeProject, clearAuthorizedViews } from "@/store/events";
import { scopeGuard } from "@/store/scopeGuard";
import { makeStore } from "@/store/store";
import { configureStore } from "@reduxjs/toolkit";
import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import reducer from "../slices/assignment-slice";
import {
  assignmentScope,
  decideAssignment,
  loadAssignmentRequests,
  searchAssignmentCandidates,
  type AssignmentRequest,
} from "../thunks/assignment-thunks";
import { createTaskPackage } from "../thunks/task-thunks";
const person = {
  id: "user-id",
  displayName: "Bodedix",
  bio: null,
  profession: null,
  specialty: null,
};
const offer: AssignmentRequest = {
  id: "offer",
  userId: person.id,
  taskId: "task",
  title: "Prepare drawings",
  revision: 3,
  status: "PENDING",
  decidedAt: null,
  displayName: person.displayName,
};
test("discovery results cannot replace a newer search or survive a scope change", () => {
  const first = { workspaceId: "workspace", search: "old" };
  const second = { workspaceId: "workspace", search: "Bodedix" };
  let s = reducer(undefined, searchAssignmentCandidates.pending("a", first));
  s = reducer(s, searchAssignmentCandidates.pending("b", second));
  s = reducer(s, searchAssignmentCandidates.fulfilled([person], "a", first));
  assert.deepEqual(s.candidates, []);
  s = reducer(s, searchAssignmentCandidates.fulfilled([person], "b", second));
  assert.equal(s.names[person.id], person.displayName);
  assert.equal(s.searchKey, "workspace:Bodedix");
  s = reducer(s, changeProject("another-project"));
  s = reducer(s, searchAssignmentCandidates.fulfilled([person], "b", second));
  assert.deepEqual(s.names, {});
  assert.deepEqual(s.candidates, []);
});
test("candidate search uses app discovery and paginates without reading member emails", async (t) => {
  const seen: Request[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    seen.push(request);
    return Response.json([person]);
  });
  const store = configureStore({
    reducer,
    middleware: (d) =>
      d({ thunk: { extraArgument: createTransport("https://api.test") } }),
  });
  await store
    .dispatch(
      searchAssignmentCandidates({
        workspaceId: "workspace",
        search: "  Bodedix  ",
        offset: 30,
      }),
    )
    .unwrap();
  const url = new URL(seen[0].url);
  assert.equal(url.pathname, "/identity/discovery/workspace");
  assert.equal(url.searchParams.get("q"), "Bodedix");
  assert.equal(url.searchParams.get("offset"), "30");
  assert.equal(url.searchParams.get("limit"), "30");
  assert.equal(seen.length, 1);
});
test("request reads follow continuation and manager reads include only their selected task", async (t) => {
  const seen: URL[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const url = new URL(request.url);
    seen.push(url);
    return Response.json({
      items: [{ ...offer, id: `offer-${seen.length}` }],
      nextOffset: seen.length === 1 ? 100 : null,
    });
  });
  const store = configureStore({
    reducer,
    middleware: (d) =>
      d({ thunk: { extraArgument: createTransport("https://api.test") } }),
  });
  const result = await store
    .dispatch(loadAssignmentRequests({ projectId: "project", taskId: "task" }))
    .unwrap();
  assert.equal(result.length, 2);
  assert.deepEqual(
    seen.map((url) => url.searchParams.get("offset")),
    ["0", "100"],
  );
  assert.ok(seen.every((url) => url.searchParams.get("taskId") === "task"));
});
test("decisions contain no recipient selector and do not grant optimistic assignee access", async (t) => {
  let payload: unknown;
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    payload = await request.json();
    return Response.json({
      id: offer.id,
      taskId: offer.taskId,
      status: "ACCEPTED",
      revision: 4,
      decidedAt: "2026-11-11T18:00:00Z",
    });
  });
  const store = makeStore();
  const body = {
    decision: "ACCEPT" as const,
    expectedRevision: 3,
    idempotencyKey: "stable-decision",
  };
  await store
    .dispatch(
      decideAssignment({ projectId: "project", taskId: offer.taskId, body }),
    )
    .unwrap();
  assert.deepEqual(payload, body);
  assert.deepEqual(store.getState().tasks.entities, {});
  store.dispatch(clearAuthorizedViews());
  assert.deepEqual(store.getState().assignments.requests, {});
});
test("pending requests are reachable without task links or full task content", () => {
  const store = makeStore();
  const arg = { projectId: "project" };
  store.dispatch(loadAssignmentRequests.pending("request", arg));
  store.dispatch(loadAssignmentRequests.fulfilled([offer], "request", arg));
  const notification = {
    id: "notification",
    kind: "TASK_ASSIGNMENT_REQUESTED",
    projectId: "project",
    taskId: "task",
    title: "Task awaiting your acceptance",
    body: "Review responsibility",
    createdAt: "2026-11-11T18:00:00Z",
    readAt: null,
    dismissedAt: null,
    destination: { kind: "PROJECT", id: "project" },
  } as InboxNotification;
  for (const compact of [false, true]) {
    const html = renderToStaticMarkup(
      <Provider store={store}>
        <NotificationRow item={notification} compact={compact} />
      </Provider>,
    );
    assert.match(html, /Prepare drawings/);
    assert.match(html, /Accept task/);
    assert.match(html, /Decline task/);
    assert.doesNotMatch(html, /href=.*tasks\/task/);
  }
  assert.deepEqual(store.getState().tasks.entities, {});
  assert.equal(notificationTarget(notification)?.href, "/notifications");
});
test("membership prerequisite failures remain recoverable rather than clearing authorized views", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { error: { code: "ASSIGNEE_MEMBERSHIP_REQUIRED" } },
      { status: 403 },
    ),
  );
  const store = makeStore();
  const result = await store.dispatch(
    createTaskPackage({
      projectId: "project",
      files: {},
      body: {
        idempotencyKey: "intent",
        task: { title: "Task", description: "", assigneeUserIds: ["user-id"] },
        checklists: [],
        starterDocuments: [],
        dependencies: [],
        taskDependencies: [],
      },
    }),
  );
  assert.ok(createTaskPackage.rejected.match(result));
  assert.equal(result.error.code, "ASSIGNEE_MEMBERSHIP_REQUIRED");
});
test("late request responses cannot repopulate a switched project", () => {
  const store = configureStore({
    reducer,
    middleware: (d) => d().prepend(scopeGuard),
  });
  const arg = { projectId: "old" };
  store.dispatch(loadAssignmentRequests.pending("old-read", arg));
  store.dispatch(changeProject("new"));
  store.dispatch(loadAssignmentRequests.fulfilled([offer], "old-read", arg));
  assert.equal(store.getState().requests[assignmentScope(arg)], undefined);
});

test("people search rejects empty, short and oversized queries before making API requests", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json([]);
  });
  const store = makeStore();
  const { discoverPeople } =
    await import("@/features/identity/thunks/user-management-thunks");
  for (const search of ["", "  ", "B", "B".repeat(81)]) {
    await assert.rejects(
      store
        .dispatch(
          searchAssignmentCandidates({ workspaceId: "workspace", search }),
        )
        .unwrap(),
    );
    await assert.rejects(
      store
        .dispatch(discoverPeople({ workspaceId: "workspace", search }))
        .unwrap(),
    );
  }
  assert.equal(calls, 0);
});

test("workspace search preserves the discovery-disabled reason for the UI", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { error: { code: "DISCOVERY_UNAVAILABLE" } },
      { status: 403 },
    ),
  );
  const { searchWorkspace } =
    await import("@/features/collaboration/thunks/search-workspace");
  const store = makeStore();
  const result = await store.dispatch(
    searchWorkspace({
      mode: "People",
      workspaceId: "workspace",
      projectId: "",
      query: "Bodedix",
      offset: 0,
    }),
  );
  assert.ok(searchWorkspace.rejected.match(result));
  const { userMessage } = await import("@/shared/lib/user-message");
  assert.match(
    userMessage(result.error.message),
    /discovery is disabled for this workspace/i,
  );
});

test("users without workspace membership can reach notifications from onboarding", async () => {
  const { WorkspaceGate } =
    await import("@/features/projects/components/workspace-gate");
  const store = makeStore();
  const html = renderToStaticMarkup(
    <Provider store={store}>
      <WorkspaceGate openingProject={false} onCreated={() => undefined} />
    </Provider>,
  );
  assert.match(html, /href="\/notifications"/);
  assert.match(html, /View notifications/);
  assert.equal(store.getState().projects.workspaceId, "");
});
