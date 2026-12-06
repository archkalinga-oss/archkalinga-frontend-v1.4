import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { configureStore } from "@reduxjs/toolkit";
import { createTransport } from "@/shared/api/client";
import type { LiveContext } from "../interfaces/live-context";
import { listenForLiveEvents } from "../thunks/live-events-thunk";

test("one user stream refreshes the latest route and still clears revoked views and ended sessions", async (t) => {
  const seen: string[] = [];
  const actions: string[] = [];
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(value) {
      controller = value;
    },
  });
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    seen.push(request.url);
    if (request.url.endsWith("/notifications/events"))
      return new Response(stream, {
        headers: { "Content-Type": "text/event-stream" },
      });
    return Response.json([]);
  });
  const store = configureStore({
    reducer: (state = 0, action) => {
      actions.push(action.type);
      return state;
    },
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: createTransport("https://live.test") },
      }),
  });
  let context: LiveContext = { projectId: "first", taskId: "task-one" };
  const pending = store.dispatch(
    listenForLiveEvents({ readContext: () => context }),
  );
  const waitFor = async (condition: () => boolean) => {
    for (let i = 0; i < 100 && !condition(); i++) await setImmediate();
    assert.equal(condition(), true);
  };
  const reconcile = () =>
    controller.enqueue(
      new TextEncoder().encode(
        `data: ${JSON.stringify({ version: 1, eventId: crypto.randomUUID(), kind: "RECONCILE", scope: "AUTHORIZED_VIEWS_AND_INBOX", clearUnauthorizedViews: true, refetchOnReconnect: true })}\n\n`,
      ),
    );
  try {
    await waitFor(() =>
      seen.some((url) => url.endsWith("/notifications/events")),
    );
    reconcile();
    await waitFor(() =>
      seen.some((url) => url.endsWith("/projects/first/tasks/task-one")),
    );
    context = { projectId: "second", taskId: "task-two", view: "board" };
    reconcile();
    await waitFor(() =>
      seen.some((url) => url.endsWith("/projects/second/tasks/task-two")),
    );
    assert.equal(
      seen.filter((url) => url.endsWith("/notifications/events")).length,
      1,
    );
    assert.equal(
      actions.filter((type) => type === "session/clearAuthorizedViews").length,
      2,
    );
    controller.enqueue(
      new TextEncoder().encode(
        `data: ${JSON.stringify({ version: 1, eventId: crypto.randomUUID(), kind: "SESSION_ENDED", scope: "ALL_CACHED_VIEWS", clear: true })}\n\n`,
      ),
    );
    await waitFor(() => actions.includes("session/expired"));
    assert(actions.includes("session/clearUserData"));
  } finally {
    pending.abort();
    controller!.close();
    await pending;
  }
});

test("event bursts invalidate immediately and coalesce pending reads onto the latest route", async (t) => {
  const seen: string[] = [];
  const actions: string[] = [];
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const stream = new ReadableStream<Uint8Array>({
    start(value) {
      controller = value;
    },
  });
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    seen.push(request.url);
    if (request.url.endsWith("/notifications/events"))
      return new Response(stream);
    await gate;
    return Response.json({
      items: [],
      hasMore: false,
      nextOffset: null,
      total: 0,
    });
  });
  const store = configureStore({
    reducer: (state = 0, action) => {
      actions.push(action.type);
      return state;
    },
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: createTransport("https://live.test") },
      }),
  });
  let context: LiveContext = { projectId: "first", taskId: "one" };
  const pending = store.dispatch(
    listenForLiveEvents({ readContext: () => context }),
  );
  const waitFor = async (condition: () => boolean) => {
    for (let i = 0; i < 100 && !condition(); i++) await setImmediate();
    assert.equal(condition(), true);
  };
  const event = () =>
    controller.enqueue(
      new TextEncoder().encode(
        `data: ${JSON.stringify({ version: 1, eventId: crypto.randomUUID(), kind: "RECONCILE", scope: "AUTHORIZED_VIEWS_AND_INBOX", clearUnauthorizedViews: true, refetchOnReconnect: true })}\n\n`,
      ),
    );
  try {
    await waitFor(() =>
      seen.some((url) => url.endsWith("/notifications/events")),
    );
    event();
    await waitFor(() =>
      seen.some((url) => url.endsWith("/projects/first/tasks/one")),
    );
    context = { projectId: "intermediate", taskId: "two" };
    event();
    context = { projectId: "latest", taskId: "three" };
    event();
    await waitFor(
      () =>
        actions.filter((type) => type === "session/clearAuthorizedViews")
          .length === 3,
    );
    assert.equal(
      seen.some((url) => url.includes("/projects/intermediate")),
      false,
    );
    assert.equal(
      seen.some((url) => url.includes("/projects/latest")),
      false,
    );
    release();
    await waitFor(() =>
      seen.some((url) => url.endsWith("/projects/latest/tasks/three")),
    );
    assert.equal(
      seen.filter((url) => url.endsWith("/projects/latest/tasks/three")).length,
      1,
    );
    assert.equal(
      seen.some((url) => url.includes("/projects/intermediate")),
      false,
    );
  } finally {
    release();
    pending.abort();
    controller.close();
    await pending;
  }
});
