import assert from "node:assert/strict";
import test from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { createTransport } from "@/shared/api/client";
import { clearAuthorizedViews } from "@/store/events";
import reducer from "../slices/schedule-slice";
import { loadSchedule } from "../thunks/schedule-thunks";
import type { ScheduleState } from "../interfaces/schedule-state";

const page = (runId: string, id: string, nextOffset: number | null) =>
  ({
    runId,
    status: "READY",
    algorithmVersion: "1",
    calendar: null,
    titleSource: "CURRENT",
    items: [
      {
        id,
        kind: "task",
        currentTitle: id,
        parentTaskId: null,
        branchedToTaskId: null,
        earlyStart: "2026-10-05",
        earlyFinish: "2026-10-06",
        lateStart: "2026-10-05",
        lateFinish: "2026-10-06",
        totalFloatDays: 0,
        freeFloatDays: 0,
        critical: true,
      },
    ],
    dependencies: [],
    hasMore: nextOffset !== null,
    nextOffset,
  }) as NonNullable<ScheduleState["projection"]>;

test("later pages pin the first run, reject duplicate/skipped requests, and cannot supersede a refresh", async (t) => {
  const seen: URL[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const url = new URL(request.url);
    seen.push(url);
    if (seen.length === 3) {
      await gate;
      return Response.json(page("new", "replacement", 100));
    }
    return Response.json(
      seen.length === 1
        ? page("old", "first", 100)
        : page("old", "second", null),
    );
  });
  const store = configureStore({
    reducer: { scheduling: reducer },
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: createTransport("https://pagination.test") },
      }),
  });
  await store.dispatch(loadSchedule({ projectId: "p" }));
  await store.dispatch(loadSchedule({ projectId: "p", offset: 200 }));
  await store.dispatch(loadSchedule({ projectId: "other", offset: 100 }));
  assert.equal(seen.length, 1);
  await store.dispatch(loadSchedule({ projectId: "p", offset: 100 }));
  assert.equal(seen[1].searchParams.get("runId"), "old");
  assert.deepEqual(
    store.getState().scheduling.projection?.items.map((x) => x.id),
    ["first", "second"],
  );
  await store.dispatch(loadSchedule({ projectId: "p", offset: 100 }));
  assert.equal(seen.length, 2);
  const refresh = store.dispatch(loadSchedule({ projectId: "p" }));
  await store.dispatch(
    loadSchedule({ projectId: "p", offset: 100, runId: "old" }),
  );
  assert.equal(store.getState().scheduling.loading, true);
  release();
  await refresh;
  assert.deepEqual(
    store.getState().scheduling.projection?.items.map((x) => x.id),
    ["replacement"],
  );
});

test("out-of-order pages and post-invalidation responses never repopulate another view", () => {
  const args = { projectId: "p" };
  let state = reducer(undefined, loadSchedule.pending("first", args));
  state = reducer(
    state,
    loadSchedule.fulfilled(page("one", "first", 100), "first", args),
  );
  const append = { ...args, offset: 100, runId: "one" };
  state = reducer(state, loadSchedule.pending("append", append));
  state = reducer(state, loadSchedule.pending("refresh", args));
  state = reducer(
    state,
    loadSchedule.fulfilled(page("two", "new", 100), "refresh", args),
  );
  state = reducer(
    state,
    loadSchedule.fulfilled(page("one", "stale", null), "append", append),
  );
  assert.equal(state.projection?.runId, "two");
  assert.deepEqual(
    state.projection?.items.map((x) => x.id),
    ["new"],
  );
  state = reducer(state, clearAuthorizedViews());
  state = reducer(
    state,
    loadSchedule.fulfilled(page("one", "private", null), "append", append),
  );
  assert.equal(state.projection, undefined);
  assert.equal(state.loaded, false);
});
