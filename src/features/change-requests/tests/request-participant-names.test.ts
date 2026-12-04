import assert from "node:assert/strict";
import test from "node:test";
import { requestParticipantNames } from "../utils/request-participant-names";

test("resolves requester and responsible reportee from task API people without project membership data", () => {
  const names = requestParticipantNames([
    {
      id: "origin",
      title: "Originating task",
      reportee: { id: "responsible", displayName: "Alice" },
      assignees: [{ id: "requester", displayName: "Bob" }],
    },
    {
      id: "parent",
      title: "Parent task",
      reportee: { id: "escalated", displayName: "Carol" },
    },
    { id: "partial", title: "Cached detail without people" },
  ]);
  assert.equal(names.unknown, undefined);
  assert.deepEqual(names, {
    responsible: "Alice",
    requester: "Bob",
    escalated: "Carol",
  });
});

test("loads names through the paginated task API and clears them on project switch", async (t) => {
  const { configureStore } = await import("@reduxjs/toolkit");
  const { createTransport } = await import("@/shared/api/client");
  const { default: reducer } =
    await import("@/features/tasks/slices/task-slice");
  const { loadProjectTasks } =
    await import("@/features/tasks/thunks/task-thunks");
  const { changeProject } = await import("@/store/events");
  const seen: URL[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const url = new URL(request.url);
    seen.push(url);
    assert.equal(url.pathname, "/projects/project/views/tree");
    const offset = Number(url.searchParams.get("offset"));
    return Response.json({
      items:
        offset === 0
          ? Array.from({ length: 100 }, (_, index) => ({
              id: `task-${index}`,
              title: "Task",
              assignees: [],
              reportee: { id: "responsible", displayName: "Alice" },
            }))
          : [
              {
                id: "origin",
                title: "Originating task",
                assignees: [{ id: "requester", displayName: "Bob" }],
                reportee: { id: "responsible", displayName: "Alice" },
              },
            ],
    });
  });
  const store = configureStore({
    reducer,
    middleware: (defaults) =>
      defaults({
        thunk: { extraArgument: createTransport("https://api.test") },
      }),
  });
  await store.dispatch(loadProjectTasks({ projectId: "project" })).unwrap();
  const names = requestParticipantNames(
    Object.values(store.getState().entities),
  );
  assert.equal(names.requester, "Bob");
  assert.equal(names.responsible, "Alice");
  assert.deepEqual(
    seen.map((url) => url.searchParams.get("offset")),
    ["0", "100"],
  );
  store.dispatch(changeProject("other"));
  assert.deepEqual(
    requestParticipantNames(Object.values(store.getState().entities)),
    {},
  );
});
