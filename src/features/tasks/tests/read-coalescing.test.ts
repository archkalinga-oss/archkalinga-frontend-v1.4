import assert from "node:assert/strict";
import test from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { createTransport } from "@/shared/api/client";
import { clearAuthorizedViews } from "@/store/events";
import tasks from "../slices/task-slice";
import { loadChecklistBoard, loadProjectTasks } from "../thunks/task-thunks";

for (const view of ["board", "tree"] as const)
  test(`${view} suppresses only identical in-flight reads and always refetches after invalidation`, async (t) => {
    let calls = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    t.after(() => release());
    t.mock.method(globalThis, "fetch", async () => {
      const call = ++calls;
      if (call === 1) await gate;
      const id = call === 1 ? "stale" : "fresh";
      return Response.json(
        view === "board"
          ? {
              cardKind: "CHECKLIST",
              items: [{ id, task: { id: "owner", title: "Owner" } }],
              total: 1,
              hasMore: false,
              nextOffset: null,
            }
          : { items: [{ id, title: id, parent: null }] },
      );
    });
    const store = configureStore({
      reducer: { tasks },
      middleware: (getDefault) =>
        getDefault({
          thunk: { extraArgument: createTransport("https://coalescing.test") },
        }),
    });
    const read = () =>
      view === "board"
        ? store.dispatch(loadChecklistBoard({ projectId: "p" }))
        : store.dispatch(loadProjectTasks({ projectId: "p" }));
    const old = read();
    const duplicate = await read();
    assert.equal(duplicate.meta.requestStatus, "rejected");
    for (let tick = 0; tick < 100 && calls < 1; tick++)
      await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls, 1);
    store.dispatch(clearAuthorizedViews());
    await read();
    assert.equal(calls, 2);
    release();
    await old;
    assert.deepEqual(store.getState().tasks[view].ids, ["fresh"]);
    await read();
    assert.equal(calls, 3);
    const cancelled = read();
    cancelled.abort();
    const replacement = await read();
    await cancelled;
    assert.equal(replacement.meta.requestStatus, "fulfilled");
    assert.deepEqual(store.getState().tasks[view].ids, ["fresh"]);
  });
