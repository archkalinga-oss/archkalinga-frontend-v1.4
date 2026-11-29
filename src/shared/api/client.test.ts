import assert from "node:assert/strict";
import test from "node:test";
import { apiData, ApiError, createTransport } from "./client";
test("API errors preserve the backend message for account feedback", () => {
  const message = "No account was found with this email address.";
  assert.throws(
    () =>
      apiData({
        response: new Response("", { status: 404 }),
        error: { error: { code: "ACCOUNT_NOT_FOUND", message } },
      }),
    (error: unknown) =>
      error instanceof ApiError &&
      error.message === message &&
      error.code === "ACCOUNT_NOT_FOUND" &&
      error.status === 404,
  );
});
test("API errors preserve status, code and validation details", () => {
  assert.throws(
    () =>
      apiData({
        response: new Response("", { status: 409 }),
        error: {
          error: {
            code: "REVISION_CONFLICT",
            details: { expectedRevision: 2 },
          },
        },
      }),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === "REVISION_CONFLICT" &&
      error.message === "REVISION CONFLICT",
  );
});
test("an empty successful response is not fabricated data", () => {
  assert.throws(
    () => apiData({ response: new Response(null, { status: 200 }) }),
    ApiError,
  );
});
test("base URL rejects embedded credentials and non-http schemes", () => {
  for (const value of [
    "https://user:secret@example.com",
    "file:///tmp/api",
    "http://example.com?token=secret",
  ])
    assert.throws(() => createTransport(value));
});

test("presentation never leaks diagnostics and leaves the original API failure intact", async () => {
  const { userMessage } = await import("../lib/user-message");
  const failure = new ApiError(500, "DATABASE_FAILURE", {
    token: "private",
    trace: "internal",
  });
  const shown = userMessage(
    failure,
    "Your tasks couldn’t be loaded. Please try again.",
  );
  assert.equal(shown, "Your tasks couldn’t be loaded. Please try again.");
  assert.doesNotMatch(shown, /DATABASE|private|internal|500/);
  assert.equal(failure.code, "DATABASE_FAILURE");
  assert.deepEqual(failure.details, { token: "private", trace: "internal" });
  assert.match(userMessage("REVISION_CONFLICT"), /changed since you opened/);
  assert.match(userMessage("HTTP_403"), /don’t have access/);
  assert.match(userMessage("HTTP_401"), /sign in again/);
  assert.doesNotMatch(userMessage("REQUEST_FAILED"), /REQUEST|FAILED/);
});

test("concurrent unauthorized reads rotate once and replay with the new bearer", async (t) => {
  const locationDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "location",
  );
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { origin: "http://localhost:3000" },
  });
  t.after(() => {
    if (locationDescriptor)
      Object.defineProperty(globalThis, "location", locationDescriptor);
    else Reflect.deleteProperty(globalThis, "location");
  });
  let rotations = 0;
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith("/bootstrap"))
      return Response.json({ csrfToken: "csrf" });
    if (path.endsWith("/refresh")) {
      rotations++;
      assert.equal(request.headers.get("x-csrf-token"), "csrf");
      await new Promise((resolve) => setTimeout(resolve, 5));
      return Response.json({
        accessToken: "new",
        csrfToken: "rotated",
        expiresIn: 3600,
      });
    }
    return request.headers.get("Authorization") === "Bearer new"
      ? Response.json([])
      : Response.json(
          { error: { code: "SESSION_EXPIRED", requestId: "request" } },
          { status: 401 },
        );
  });
  const transport = createTransport("http://localhost:7014");
  transport.accept({
    accessToken: "old",
    csrfToken: "old-csrf",
    expiresIn: 3600,
  });
  const responses = await Promise.all([
    transport.client.GET("/workspaces"),
    transport.client.GET("/identity/sessions"),
  ]);
  assert.equal(rotations, 1);
  assert.equal(transport.getCsrf(), "rotated");
  responses.forEach((response) =>
    assert.deepEqual(apiData<unknown>(response), []),
  );
});

test("submission adapters preserve JSON, multipart boundaries and DELETE bodies", async (t) => {
  const seen: Request[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    seen.push(request);
    return Response.json({
      receipt: { taskId: "task", runId: "run" },
      current: { id: "task", checklist: [], children: [] },
      replayed: false,
    });
  });
  const { createTaskPackage } =
    await import("../../features/tasks/thunks/task-thunks");
  const { makeStore } = await import("../../store/store");
  const store = makeStore();
  const body = {
    idempotencyKey: "stable-key",
    task: {
      title: "Draft",
      description: "",
      assigneeUserIds: [],
    },
    checklists: [],
    dependencies: [],
    taskDependencies: [],
    starterDocuments: [],
  };
  await store
    .dispatch(createTaskPackage({ projectId: "project", body, files: {} }))
    .unwrap();
  assert.equal(
    new URL(seen[0].url).pathname,
    "/projects/project/task-submissions",
  );
  assert.match(seen[0].headers.get("content-type") ?? "", /application\/json/);
  assert.deepEqual(await seen[0].json(), body);
  const file = new File(["drawing"], "drawing.txt");
  await store
    .dispatch(
      createTaskPackage({
        projectId: "project",
        body: {
          ...body,
          starterDocuments: [
            {
              mode: "UPLOAD",
              name: "Drawing",
              description: "",
              fileKey: "drawing",
            },
          ],
        },
        files: { drawing: file },
      }),
    )
    .unwrap();
  assert.match(
    seen[1].headers.get("content-type") ?? "",
    /multipart\/form-data; boundary=/,
  );
  const form = await seen[1].formData();
  assert.equal((form.get("drawing") as File).name, "drawing.txt");
  assert.equal(
    JSON.parse(String(form.get("payload"))).idempotencyKey,
    "stable-key",
  );
  const transport = createTransport("http://localhost:7014");
  const { contractOperations } = await import("./operations");
  const api = contractOperations(transport.client);
  await api.ScheduleItemsController_removeDependency({
    params: { path: { projectId: "project", kind: "task", id: "edge" } },
    body: { expectedRevision: 2, idempotencyKey: "unchanged-intent" },
  });
  assert.equal(seen[2].method, "DELETE");
  assert.deepEqual(await seen[2].json(), {
    expectedRevision: 2,
    idempotencyKey: "unchanged-intent",
  });
});

test("change request attachments use supported JSON and multipart routes without altering the retry key", async (t) => {
  const seen: Request[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    seen.push(request);
    return Response.json({ messageId: "message", attachmentId: "attachment" });
  });
  const { sendRequestMessage } =
    await import("../../features/change-requests/thunks/request-thunks");
  const { makeStore } = await import("../../store/store");
  const store = makeStore();
  const body = {
    body: "Evidence",
    expectedRevision: 3,
    idempotencyKey: "unchanged-upload",
  };
  await store
    .dispatch(
      sendRequestMessage({
        projectId: "project",
        requestId: "request",
        body,
        file: new File(["notes"], "notes.txt", { type: "text/plain" }),
      }),
    )
    .unwrap();
  assert.equal(
    new URL(seen[0].url).pathname,
    "/projects/project/change-requests/request/files",
  );
  assert.deepEqual(await seen[0].json(), {
    ...body,
    fileName: "notes.txt",
    contentType: "text/plain",
    bytesBase64: btoa("notes"),
  });
  await store
    .dispatch(
      sendRequestMessage({
        projectId: "project",
        requestId: "request",
        body,
        file: new File([new Uint8Array(70 * 1024)], "drawing.bin"),
      }),
    )
    .unwrap();
  assert.equal(
    new URL(seen[1].url).pathname,
    "/projects/project/change-requests/request/files/multipart",
  );
  const form = await seen[1].formData();
  assert.deepEqual(JSON.parse(String(form.get("payload"))), body);
  assert.equal((form.get("file") as File).size, 70 * 1024);
});

test("unrecoverable proactive refresh clears the session once before sending protected work", async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    value: { origin: "http://localhost:3000" },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, "location", descriptor);
    else Reflect.deleteProperty(globalThis, "location");
  });
  const paths: string[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    paths.push(new URL(request.url).pathname);
    return Response.json(
      { error: { code: "SESSION_REVOKED", requestId: "request" } },
      { status: 401 },
    );
  });
  const transport = createTransport("http://localhost:7014");
  let expired = 0;
  transport.setUnauthorizedHandler(() => {
    expired++;
  });
  transport.accept({ accessToken: "expired", csrfToken: "csrf", expiresIn: 0 });
  await assert.rejects(transport.client.GET("/workspaces"), ApiError);
  assert.equal(expired, 1);
  assert.equal(transport.getCsrf(), "");
  assert.deepEqual(paths, ["/identity/sessions/bootstrap"]);
});

test("document uploads include the required file body rather than an empty POST", async (t) => {
  let uploaded: Request | undefined;
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    uploaded = request;
    return Response.json({ id: "attachment", version: 1 });
  });
  const { uploadDocumentVersion } =
    await import("../../features/documents/thunks/document-thunks");
  const { makeStore } = await import("../../store/store");
  await makeStore()
    .dispatch(
      uploadDocumentVersion({
        projectId: "project",
        id: "document",
        idempotencyKey: "document-upload-original-key",
        file: new File(["synthetic notes"], "notes.txt", {
          type: "text/plain",
        }),
      }),
    )
    .unwrap();
  assert.ok(uploaded);
  assert.match(
    uploaded.headers.get("content-type") ?? "",
    /multipart\/form-data; boundary=/,
  );
  const form = await uploaded.formData();
  assert.equal(form.get("idempotencyKey"), "document-upload-original-key");
  assert.equal((form.get("file") as File).name, "notes.txt");
  assert.equal(await (form.get("file") as File).text(), "synthetic notes");
});

test("a wrong current password stays a form error without refreshing or ending the session", async (t) => {
  let unauthorized = 0;
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    requests.push(new URL(request.url).pathname);
    return Response.json(
      { error: { code: "INVALID_CREDENTIALS" } },
      { status: 401 },
    );
  });
  const transport = createTransport("http://localhost:7014");
  transport.accept({
    accessToken: "valid-session",
    csrfToken: "csrf",
    expiresIn: 3600,
  });
  transport.setUnauthorizedHandler(() => unauthorized++);
  for (const path of [
    "/identity/sessions/reauthenticate",
    "/identity/accounts/change-password",
  ] as const) {
    const response =
      path === "/identity/sessions/reauthenticate"
        ? await transport.client.POST(path, { body: { password: "incorrect" } })
        : await transport.client.POST(path, {
            body: {
              currentPassword: "incorrect",
              newPassword: "synthetic-new-password",
            },
          });
    assert.throws(
      () => apiData<unknown>(response),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_CREDENTIALS",
    );
  }
  assert.equal(unauthorized, 0);
  assert.deepEqual(requests, [
    "/identity/sessions/reauthenticate",
    "/identity/accounts/change-password",
  ]);
});
