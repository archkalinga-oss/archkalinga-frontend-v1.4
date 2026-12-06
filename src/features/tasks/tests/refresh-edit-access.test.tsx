import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { clearAuthorizedViews } from "@/store/events";
import reducer, { initialTaskState } from "../slices/task-slice";
import { taskEditAccess } from "../utils/task-edit-access";
import { loadTask } from "../thunks/task-thunks";
import { TaskChecklistSection } from "../components/task-detail/task-checklist-section";
import type { TaskSummary } from "../interfaces/task-types";
import { configureStore } from "@reduxjs/toolkit";
import { createTransport } from "@/shared/api/client";

test("temporary permission read failures remain unverified and a fresh retry restores access", async (t) => {
  let status = 503;
  const task = {
    id: "task",
    title: "Private task",
    capabilities: { canManage: true },
    checklist: [],
    children: [],
  };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      status === 200 ? task : { code: "ERROR", message: "Read unavailable" },
      { status },
    ),
  );
  const store = configureStore({
    reducer,
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: createTransport("https://recovery.test") },
      }),
  });
  const args = { projectId: "project", taskId: "task" };
  await store.dispatch(loadTask(args));
  assert.equal(taskEditAccess(store.getState(), "task"), "unverified");
  status = 200;
  await store.dispatch(loadTask(args));
  assert.equal(taskEditAccess(store.getState(), "task"), "allowed");
  status = 404;
  await store.dispatch(loadTask(args));
  assert.equal(taskEditAccess(store.getState(), "task"), "denied");
  assert.equal(store.getState().entities.task, undefined);
});

test("a pending recheck gates canonical edit fields; terminal denial cannot be undone by an old response", () => {
  const task = { id: "task", capabilities: { canManage: true } } as TaskSummary;
  const args = { projectId: "project", taskId: "task" };
  let state = {
    ...initialTaskState,
    entities: { task },
    detailRequests: { task: "prior" },
  };
  assert.equal(taskEditAccess(state, "task"), "allowed");
  state = reducer(state, clearAuthorizedViews()) as typeof state;
  assert.equal(taskEditAccess(state, "task"), "checking");
  state = reducer(state, loadTask.pending("old", args)) as typeof state;
  state = reducer(state, loadTask.pending("fresh", args)) as typeof state;
  state = reducer(
    state,
    loadTask.rejected(
      Object.assign(new Error("NOT_FOUND"), { code: "ACCESS_LOST" }),
      "fresh",
      args,
    ),
  ) as typeof state;
  assert.equal(taskEditAccess(state, "task"), "denied");
  state = reducer(
    state,
    loadTask.fulfilled(task as never, "old", args),
  ) as typeof state;
  assert.equal(taskEditAccess(state, "task"), "denied");
  assert.equal(state.entities.task, undefined);
});

test("loading checklist details never claims an empty or completed task", () => {
  const props = {
    items: [],
    completed: 0,
    showCompleted: true,
    setShowCompleted: () => {},
    task: { id: "task" } as TaskSummary,
    projectId: "p",
    taskId: "task",
  };
  const loading = renderToStaticMarkup(
    <TaskChecklistSection {...props} loading />,
  );
  assert.match(loading, /Loading checklist items/);
  assert.doesNotMatch(loading, /No checklist items yet|0 of 0|completed/);
  const empty = renderToStaticMarkup(
    <TaskChecklistSection {...props} loading={false} />,
  );
  assert.match(empty, /No checklist work is defined/);
  assert.match(empty, /To do at 0%/);
  assert.match(empty, /cannot be submitted or reviewed on its own/);
  assert.doesNotMatch(empty, /Use Add work/);
  const manager = renderToStaticMarkup(
    <TaskChecklistSection
      {...props}
      task={{
        ...props.task,
        capabilities: { canManage: true, canExecute: false, canReview: true },
      }}
    />,
  );
  assert.match(manager, /Add work/);
  const parent = renderToStaticMarkup(
    <TaskChecklistSection
      {...props}
      task={{ ...props.task, children: [{ id: "child", title: "Child work" }] }}
    />,
  );
  assert.match(parent, /progress comes from child tasks/);
  assert.doesNotMatch(parent, /stays To do at 0%/);
});
