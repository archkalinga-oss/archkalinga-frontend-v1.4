import { TaskDiscussion } from "@/features/collaboration/components/task-discussion";
import { makeStore } from "@/store/store";
import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import {
  defaultTaskBundleLimits,
  validateTaskBundleFiles,
  type TaskBundleInput,
} from "../api/task-bundle-api";

test("discussion Save submits its form instead of rendering an inert button", () => {
  const html = renderToStaticMarkup(
    <Provider store={makeStore()}>
      <TaskDiscussion projectId="project" taskId="task" />
    </Provider>,
  );
  const button = html.match(/<button\b[^>]*>Save comment<\/button>/)?.[0];
  assert.ok(button);
  assert.match(button, /type="submit"/);
});

test("wizard rejects fractional durations/lags and ambiguous upload references", () => {
  const input: TaskBundleInput = {
    idempotencyKey: "stable-intent",
    task: {
      title: "Drawing",
      description: "",
      parentTaskId: null,
      assigneeUserIds: [],
    },
    checklists: [],
    dependencies: [],
    taskDependencies: [],
    starterDocuments: [],
  };
  assert.doesNotThrow(() =>
    validateTaskBundleFiles(input, [], defaultTaskBundleLimits),
  );
  assert.throws(
    () =>
      validateTaskBundleFiles(
        { ...input, task: { ...input.task, durationDays: 1.5 } },
        [],
        defaultTaskBundleLimits,
      ),
    /whole number/,
  );
  assert.throws(
    () =>
      validateTaskBundleFiles(
        {
          ...input,
          taskDependencies: [
            { predecessorTaskId: "task", type: "FS", lagDays: -0.5 },
          ],
        },
        [],
        defaultTaskBundleLimits,
      ),
    /whole number/,
  );
  assert.doesNotThrow(() =>
    validateTaskBundleFiles(
      {
        ...input,
        taskDependencies: [
          { predecessorTaskId: "task", type: "FS", lagDays: -1 },
        ],
      },
      [],
      defaultTaskBundleLimits,
    ),
  );
  assert.throws(
    () =>
      validateTaskBundleFiles(
        {
          ...input,
          starterDocuments: [
            { mode: "FROM_DELIVERABLE", name: "Evidence", description: "" },
          ],
        },
        [],
        defaultTaskBundleLimits,
      ),
    /source evidence/,
  );
  assert.throws(
    () =>
      validateTaskBundleFiles(
        {
          ...input,
          starterDocuments: [
            {
              mode: "UPLOAD",
              name: "Drawing",
              description: "",
              fileKey: "file",
              sourceAttachmentId: "source",
            },
          ],
        },
        [{ fileKey: "file", file: new File(["drawing"], "drawing.txt") }],
        defaultTaskBundleLimits,
      ),
    /cannot reference/,
  );
});

test("service connection results survive project view invalidation", async () => {
  const { checkBackend } =
    await import("@/features/health/thunks/health-thunks");
  const { clearAuthorizedViews } = await import("@/store/events");
  const store = makeStore();
  store.dispatch(checkBackend.pending("health-check", undefined));
  store.dispatch(clearAuthorizedViews());
  store.dispatch(
    checkBackend.fulfilled(
      { live: "ok", ready: "ready" },
      "health-check",
      undefined,
    ),
  );
  assert.equal(store.getState().health.loading, false);
  assert.equal(store.getState().health.available, true);
});

test("closing a document picker does not turn an aborted read into a file-action error", async () => {
  const { loadTaskDocuments } =
    await import("@/features/documents/thunks/document-thunks");
  const store = makeStore();
  const arg = { projectId: "project", taskId: "task" };
  store.dispatch(loadTaskDocuments.pending("documents-request", arg));
  const aborted = new Error("Aborted");
  aborted.name = "AbortError";
  store.dispatch(loadTaskDocuments.rejected(aborted, "documents-request", arg));
  assert.equal(store.getState().documents.loading, false);
  assert.equal(store.getState().documents.error, undefined);
});

test("parallel file currentVersionsByDocumentId stay attached to their documents and are cleared on project switch", async () => {
  const { loadCurrentDocumentVersion } =
    await import("@/features/documents/thunks/document-thunks");
  const { changeProject } = await import("@/store/events");
  const store = makeStore();
  const a = { projectId: "project", id: "a" },
    b = { projectId: "project", id: "b" };
  const preview = (id: string) =>
    ({
      document: { id },
      currentVersion: { id: `file-${id}`, fileName: `${id}.pdf` },
      versions: [],
      revisions: [],
      offset: 0,
      limit: 30,
    }) as unknown as Parameters<typeof loadCurrentDocumentVersion.fulfilled>[0];
  store.dispatch(loadCurrentDocumentVersion.pending("read-a", a));
  store.dispatch(loadCurrentDocumentVersion.pending("read-b", b));
  store.dispatch(
    loadCurrentDocumentVersion.fulfilled(preview("b"), "read-b", b),
  );
  store.dispatch(
    loadCurrentDocumentVersion.fulfilled(preview("a"), "read-a", a),
  );
  assert.equal(
    store.getState().documents.currentVersionsByDocumentId.a?.fileName,
    "a.pdf",
  );
  assert.equal(
    store.getState().documents.currentVersionsByDocumentId.b?.fileName,
    "b.pdf",
  );
  assert.equal(store.getState().documents.history, undefined);
  store.dispatch(loadCurrentDocumentVersion.pending("late", a));
  store.dispatch(changeProject("another-project"));
  store.dispatch(loadCurrentDocumentVersion.fulfilled(preview("a"), "late", a));
  assert.deepEqual(store.getState().documents.currentVersionsByDocumentId, {});
});

test("detail readiness follows document pagination and separates uploaded files from missing files", async () => {
  const { configureStore } = await import("@reduxjs/toolkit");
  const { default: reducer } =
    await import("../slices/task-detail-summary-slice");
  const { loadTaskDetailSummary } =
    await import("../thunks/task-detail-summary-thunks");
  const { taskDetailSummaryKey } =
    await import("../selectors/task-detail-summary-selectors");
  const documents = Array.from({ length: 30 }, (_, i) => ({
    document: { id: `other-${i}`, checklistItemId: "other", deletedAt: null },
    definition: { name: "Other work" },
  }));
  const client = {
    GET: async (
      path: string,
      options: {
        params: {
          query?: { offset?: number };
          path: { id?: string; runId?: string };
        };
      },
    ) => {
      let data: unknown;
      if (path.endsWith("/documents"))
        data = options.params.query?.offset
          ? [
              {
                document: {
                  id: "uploaded",
                  checklistItemId: "item",
                  deletedAt: null,
                },
                definition: { name: "Drawing" },
                latestFile: { id: "file", tombstonedAt: null },
              },
              {
                document: {
                  id: "missing",
                  checklistItemId: "item",
                  deletedAt: null,
                },
                definition: { name: "Report" },
                latestFile: null,
              },
            ]
          : documents;
      else if (path.endsWith("/documents/{id}"))
        data = {
          currentVersion:
            options.params.path.id === "uploaded"
              ? { id: "file", tombstonedAt: null }
              : null,
        };
      else if (path.endsWith("/comments"))
        data = [{ deletedAt: null }, { deletedAt: "deleted" }];
      else if (path.endsWith("/change-requests"))
        data = {
          items: [{ status: "APPROVED" }, { status: "UNDER_REVIEW" }],
          hasMore: false,
        };
      else
        data = {
          status: "READY",
          earlyStartDate: "2026-11-02",
          earlyFinishDate: "2026-11-05",
        };
      return { data, response: new Response() };
    },
  };
  const store = configureStore({
    reducer,
    middleware: (getDefault) =>
      getDefault({
        thunk: {
          extraArgument: {
            client,
          } as unknown as import("@/shared/api/client").Transport,
        },
      }),
  });
  await store
    .dispatch(
      loadTaskDetailSummary({
        projectId: "project",
        taskId: "task",
        itemId: "item",
        runId: "run",
      }),
    )
    .unwrap();
  const summary =
    store.getState().entries[taskDetailSummaryKey("task", "item")];
  assert.equal(summary.documents, 2);
  assert.deepEqual(
    summary.deliverables.map((file) => file.uploaded),
    [true, false],
  );
  assert.equal(summary.comments, 1);
  assert.equal(summary.openRequests, 1);
  assert.equal(
    summary.schedule?.status === "READY"
      ? summary.schedule.earlyStartDate
      : undefined,
    "2026-11-02",
  );
});

test("late task facts cannot leak into a different project", async () => {
  const { loadTaskDetailSummary } =
    await import("../thunks/task-detail-summary-thunks");
  const { taskDetailSummaryKey } =
    await import("../selectors/task-detail-summary-selectors");
  const { changeProject } = await import("@/store/events");
  const store = makeStore();
  const arg = { projectId: "project", taskId: "task" };
  store.dispatch(loadTaskDetailSummary.pending("facts", arg));
  store.dispatch(changeProject("new-project"));
  store.dispatch(
    loadTaskDetailSummary.fulfilled(
      {
        documents: 1,
        comments: 2,
        openRequests: 0,
        deliverables: [],
        schedule: { status: "NOT_CALCULATED", runId: null, calendar: null },
      },
      "facts",
      arg,
    ),
  );
  assert.equal(
    store.getState().detailFacts.entries[taskDetailSummaryKey("task")],
    undefined,
  );
});

test("account handoffs distinguish email verification from completed verification and ignore stale completions", async () => {
  const { default: account } =
    await import("@/features/identity/slices/account-slice");
  const { signUp, verifyEmail } =
    await import("@/features/identity/thunks/account-thunks");
  const signup = {
    displayName: "QA",
    email: "qa@example.test",
    password: "synthetic-only-password",
  };
  const verify = { email: signup.email, token: "123456" };
  let state = account(undefined, signUp.pending("signup", signup));
  state = account(
    state,
    signUp.fulfilled({ accepted: true }, "signup", signup),
  );
  assert.match(state.notice!, /verification code/);
  state = account(state, verifyEmail.pending("verify", verify));
  state = account(
    state,
    signUp.fulfilled({ accepted: true }, "signup", signup),
  );
  assert.equal(state.notice, undefined);
  state = account(
    state,
    verifyEmail.fulfilled({ verified: true }, "verify", verify),
  );
  assert.equal(state.notice, "Email verified. You can now sign in.");
});

test("invitation prerequisite errors explain recovery before generic access-denied messages", async () => {
  const { userMessage } = await import("@/shared/lib/user-message");
  assert.match(
    userMessage("WORKSPACE_MEMBERSHIP_REQUIRED HTTP 403"),
    /Join the workspace first/,
  );
  assert.match(
    userMessage("EMAIL_VERIFICATION_REQUIRED HTTP 403"),
    /Verify your email/,
  );
  assert.match(
    userMessage("INVITE_RECIPIENT_MISMATCH HTTP 403"),
    /different email address/,
  );
});

test("correction readiness compares attachment versions and keeps unavailable reads unknown", async () => {
  const { correctionFileState } = await import("../utils/checklist-workflow");
  const old = [{ documentId: "report", attachmentId: "version-1" }];
  assert.equal(
    correctionFileState(
      [{ id: "report", uploaded: true, attachmentId: "version-1" }],
      old,
    ),
    "unchanged",
  );
  assert.equal(
    correctionFileState(
      [{ id: "report", uploaded: true, attachmentId: "version-2" }],
      old,
    ),
    "updated",
  );
  assert.equal(
    correctionFileState([{ id: "report", uploaded: null }], old),
    "unknown",
  );
  assert.equal(
    correctionFileState(
      [{ id: "report", uploaded: false, attachmentId: null }],
      old,
    ),
    "unknown",
  );
  assert.equal(
    correctionFileState(
      [{ id: "report", uploaded: true, attachmentId: "version-1" }],
      [],
    ),
    "unknown",
  );
});

test("six-digit input handles paste, replacement and middle deletion without losing positions", async () => {
  const { replaceOtpDigits } = await import("@/shared/ui/input-otp-utils");
  assert.deepEqual(replaceOtpDigits("", 0, "12 34-56"), {
    value: "123456",
    focus: 5,
  });
  assert.deepEqual(replaceOtpDigits("123456", 4, "654321"), {
    value: "654321",
    focus: 5,
  });
  assert.deepEqual(replaceOtpDigits("123456", 2, ""), {
    value: "12 456",
    focus: 2,
  });
  assert.deepEqual(replaceOtpDigits("12 456", 2, "9"), {
    value: "129456",
    focus: 3,
  });
  assert.deepEqual(replaceOtpDigits("12", 2, "x"), { value: "12", focus: 2 });
  assert.deepEqual(replaceOtpDigits("12", 2, "34"), {
    value: "1234",
    focus: 4,
  });
});

test("code input exposes six named numeric cells and a single autofill entry", async () => {
  const { InputOTP } = await import("@/shared/ui/input-otp");
  const html = renderToStaticMarkup(
    <InputOTP value="" onChange={() => undefined} />,
  );
  assert.equal((html.match(/aria-label="Digit [1-6] of 6"/g) ?? []).length, 6);
  assert.equal((html.match(/autoComplete="one-time-code"/g) ?? []).length, 1);
  assert.equal((html.match(/inputMode="numeric"/g) ?? []).length, 6);
});

test("authentication submission preserves the form while only bootstrap restores use the loading gate", async () => {
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { signIn, restoreSession } =
    await import("@/features/identity/thunks/identity-thunks");
  const pendingLogin = identity(
    undefined,
    signIn.pending("login", {
      email: "qa@example.test",
      password: "synthetic-password",
      deviceName: "QA",
    }),
  );
  assert.equal(pendingLogin.status, "loading");
  assert.notEqual(pendingLogin.restoring, true);
  const pendingRestore = identity(
    undefined,
    restoreSession.pending("restore", undefined),
  );
  assert.equal(pendingRestore.restoring, true);
  const restored = identity(
    pendingRestore,
    restoreSession.fulfilled(null, "restore", undefined),
  );
  assert.equal(restored.restoring, false);
});

test("device responses are scoped to their request and cleared on account changes", async () => {
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { loadSessions } =
    await import("@/features/identity/thunks/identity-thunks");
  const { clearUserData } = await import("@/store/events");
  const first = identity(undefined, loadSessions.pending("first", undefined));
  const second = identity(first, loadSessions.pending("second", undefined));
  const stale = identity(
    second,
    loadSessions.fulfilled([], "first", undefined),
  );
  assert.equal(stale.sessionsLoading, true);
  assert.equal(stale.sessionsRequestId, "second");
  const cleared = identity(second, clearUserData());
  const late = identity(
    cleared,
    loadSessions.fulfilled([], "second", undefined),
  );
  assert.deepEqual(late, cleared);
  const failed = identity(
    first,
    loadSessions.rejected(new Error("Unavailable"), "first", undefined),
  );
  assert.equal(failed.sessionsLoading, false);
  assert.ok(failed.sessionsError);
  assert.equal(failed.error, first.error);
});

test("password change clears account data and explains the required new sign-in", async () => {
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { changePassword, signOutAll } =
    await import("@/features/identity/thunks/security-thunks");
  const changed = identity(
    undefined,
    changePassword.fulfilled(undefined, "password", {
      currentPassword: "synthetic-old",
      newPassword: "synthetic-new",
    }),
  );
  assert.equal(changed.status, "anonymous");
  assert.equal(changed.profile, null);
  assert.match(changed.notice!, /Sign in with your new password/);
  assert.notEqual(changed.saving, true);
  const ended = identity(
    undefined,
    signOutAll.fulfilled(undefined, "all", undefined),
  );
  assert.match(ended.notice!, /signed out on all devices/);
});

test("device names distinguish browser and device without storing full user-agent details", async () => {
  const { deviceName } = await import("@/features/identity/utils/device-name");
  assert.equal(
    deviceName(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
    ),
    "Safari on iPhone",
  );
  assert.equal(
    deviceName(
      "Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36 Edg/130.0",
    ),
    "Edge on Windows",
  );
  assert.equal(
    deviceName("Mozilla/5.0 (Macintosh) Chrome/130.0 Safari/537.36"),
    "Chrome on macOS",
  );
});

test("anonymous bootstrap completion removes stale expired-session feedback", async () => {
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { restoreSession } =
    await import("@/features/identity/thunks/identity-thunks");
  const { sessionExpired } = await import("@/store/events");
  const expired = identity(undefined, sessionExpired());
  assert.ok(expired.error);
  const anonymous = identity(
    expired,
    restoreSession.fulfilled(null, "restore", undefined),
  );
  assert.equal(anonymous.status, "anonymous");
  assert.equal(anonymous.error, null);
});

test("successful password submission clears the transport after the server accepts it", async (t) => {
  const { configureStore } = await import("@reduxjs/toolkit");
  const { createTransport } = await import("@/shared/api/client");
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { changePassword } =
    await import("@/features/identity/thunks/security-thunks");
  const headers: (string | null)[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => {
    headers.push(request.headers.get("Authorization"));
    return Response.json({ changed: true });
  });
  const transport = createTransport("http://localhost:7014");
  transport.accept({
    accessToken: "old-session",
    csrfToken: "csrf",
    expiresIn: 3600,
  });
  const store = configureStore({
    reducer: { identity },
    middleware: (defaults) => defaults({ thunk: { extraArgument: transport } }),
  });
  await store
    .dispatch(
      changePassword({
        currentPassword: "synthetic-current",
        newPassword: "synthetic-new-password",
      }),
    )
    .unwrap();
  await transport.client.GET("/identity/me");
  assert.deepEqual(headers, ["Bearer old-session", null]);
  assert.equal(store.getState().identity.status, "anonymous");
  assert.match(store.getState().identity.notice!, /Password changed/);
});

test("confirming identity does not claim security settings were changed", async () => {
  const { default: identity } =
    await import("@/features/identity/slices/identity-slice");
  const { reauthenticate } =
    await import("@/features/identity/thunks/security-thunks");
  const confirmed = identity(
    undefined,
    reauthenticate.fulfilled(
      { reauthenticated: true },
      "reauth",
      "synthetic-current",
    ),
  );
  assert.equal(confirmed.notice, "Identity verified.");
  assert.equal(confirmed.saving, false);
});

test("password completion passes the scope guard after clearing account data", async (t) => {
  const { changePassword } =
    await import("@/features/identity/thunks/security-thunks");
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ changed: true }),
  );
  const store = makeStore();
  await store
    .dispatch(
      changePassword({
        currentPassword: "synthetic-current",
        newPassword: "synthetic-replacement",
      }),
    )
    .unwrap();
  assert.equal(store.getState().identity.status, "anonymous");
  assert.equal(store.getState().identity.profile, null);
  assert.notEqual(store.getState().identity.saving, true);
  assert.match(store.getState().identity.notice!, /Password changed/);
});

test("inbox read and dismiss keep the badge and loaded pages in sync without stale reads restoring them", async () => {
  const { default: reducer } =
    await import("@/features/collaboration/slices/collaboration-slice");
  const { loadNotifications, updateNotification } =
    await import("@/features/collaboration/thunks/collaboration-thunks");
  const item = {
    id: "one",
    userId: "user",
    sourceEventId: "event",
    kind: "TASK_ASSIGNED",
    projectId: "project",
    taskId: "task",
    title: "Task assigned",
    body: "Details",
    readAt: null,
    dismissedAt: null,
    createdAt: "2026-11-07T12:00:00Z",
    destination: { kind: "TASK" as const, projectId: "project", id: "task" },
  };
  let state = reducer(undefined, loadNotifications.pending("load", undefined));
  state = reducer(
    state,
    loadNotifications.fulfilled(
      {
        items: [item],
        nextCursor: "next",
        nextOffset: 1,
        summary: { unreadCount: 2 },
      },
      "load",
      undefined,
    ),
  );
  state = reducer(state, loadNotifications.pending("late", undefined));
  state = reducer(
    state,
    updateNotification.pending("mark", { id: "one", action: "READ" }),
  );
  state = reducer(
    state,
    updateNotification.fulfilled(
      { updatedAt: "2026-11-07T13:00:00Z" },
      "mark",
      { id: "one", action: "READ" },
    ),
  );
  assert.equal(state.summary?.unreadCount, 1);
  assert.equal(state.notifications.nextCursor, "next");
  state = reducer(
    state,
    loadNotifications.fulfilled(
      {
        items: [item],
        nextCursor: null,
        nextOffset: null,
        summary: { unreadCount: 2 },
      },
      "late",
      undefined,
    ),
  );
  assert.ok(state.notifications.items[0].readAt);
  state = reducer(
    state,
    updateNotification.pending("dismiss", { id: "one", action: "DISMISS" }),
  );
  state = reducer(
    state,
    updateNotification.fulfilled(
      { updatedAt: "2026-11-07T14:00:00Z" },
      "dismiss",
      { id: "one", action: "DISMISS" },
    ),
  );
  assert.equal(state.summary?.unreadCount, 1);
  assert.ok(state.notifications.items[0].dismissedAt);
  assert.equal(state.version, 0);
});

test("notification destinations use canonical task IDs, project deletion targets and invitations", async () => {
  const { notificationTarget, notificationTitle } =
    await import("@/features/collaboration/utils/notification-presentation");
  const item = {
    id: "n",
    userId: "u",
    sourceEventId: "e",
    kind: "CHECKLIST_SUBMIT",
    projectId: "fallback-project",
    taskId: "fallback-task",
    title: "checklist submit",
    body: "",
    readAt: null,
    dismissedAt: null,
    createdAt: "2026-11-07",
    destination: {
      kind: "TASK" as const,
      projectId: "canonical-project",
      id: "canonical-task",
    },
  };
  assert.equal(
    notificationTarget(item)?.href,
    "/projects/canonical-project/tasks/canonical-task",
  );
  assert.equal(
    notificationTarget({
      ...item,
      destination: { kind: "INVITATION", id: "invite" },
    })?.href,
    "/invitations",
  );
  assert.equal(
    notificationTarget({
      ...item,
      destination: { kind: "PROJECT", id: "project" },
    })?.href,
    "/projects/project",
  );
  assert.equal(notificationTitle(item), "Checklist submitted for review");
  assert.equal(
    notificationTitle({ ...item, title: "Drawing ready for review" }),
    "Drawing ready for review",
  );
});

test("notification loading does not replace comment state or show unrelated errors", async () => {
  const { default: reducer } =
    await import("@/features/collaboration/slices/collaboration-slice");
  const { loadNotifications } =
    await import("@/features/collaboration/thunks/collaboration-thunks");
  let state = reducer(
    undefined,
    loadNotifications.pending("notifications", undefined),
  );
  assert.equal(state.loading, false);
  state = reducer(
    state,
    loadNotifications.rejected(
      new Error("network"),
      "notifications",
      undefined,
    ),
  );
  assert.equal(state.error, undefined);
  assert.equal(state.notificationError, "network");
});
