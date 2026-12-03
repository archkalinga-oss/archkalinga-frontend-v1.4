// Requires change-request-fixture.mjs. All writes target its disposable backend only.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { configureStore } from "@reduxjs/toolkit";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createTransport } = require("../../src/shared/api/client.ts");
const requests =
  require("../../src/features/change-requests/slices/request-slice.ts").default;
const {
  sendRequestMessage,
} = require("../../src/features/change-requests/thunks/request-thunks.ts");
const f = JSON.parse(
  await readFile("/tmp/archkalinga-change-request-fixture.json", "utf8"),
);
const origin = "http://127.0.0.1:18014";
const base = `/projects/${f.projectId}`;
const checks = [];
async function api(
  actor,
  path,
  body,
  expected,
  method = body ? "POST" : "GET",
) {
  const response = await fetch(
    origin +
      (path.startsWith("/identity") || path.startsWith("/notifications")
        ? path
        : base + path),
    {
      method,
      headers: {
        Authorization: `Bearer ${f.accounts[actor].token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    },
  );
  const data = await response.json();
  assert.equal(
    response.status,
    expected ?? (method === "POST" ? 201 : 200),
    `${method} ${path}: ${response.status} ${JSON.stringify(data)}`,
  );
  return data;
}
const read = (id, actor) => api(actor, `/change-requests/${id}`);
async function command(
  id,
  actor,
  action,
  reason = `${action} integration explanation`,
  revision,
) {
  const d = revision === undefined ? await read(id, actor) : null;
  return api(actor, `/change-requests/${id}/commands`, {
    action,
    reason,
    expectedRevision: revision ?? d.revision,
    idempotencyKey: randomUUID(),
  });
}
async function createRequest(title = "HTTP integration request") {
  return (
    await api("requester", `/change-requests/tasks/${f.leaf.id}`, {
      title,
      reason: "Verify route",
      impactType: "SCOPE",
      proposedChanges: "Correct the detail",
      idempotencyKey: randomUUID(),
    })
  ).requestId;
}
async function createTask(actor, id, required) {
  const result = await api(actor, "/task-submissions", {
    idempotencyKey: randomUUID(),
    relatedChangeRequestId: id,
    requiredForResolution: required,
    task: {
      title: required
        ? "Required integration work"
        : "Context integration work",
      assigneeUserIds: [f.accounts[actor].id],
    },
    checklists: [{ localId: "work", title: "Executable resolution work" }],
  });
  const task = result.current;
  await api(actor, `/tasks/${task.id}/assignment-decision`, {
    decision: "ACCEPT",
    expectedRevision: 1,
    idempotencyKey: randomUUID(),
  });
  return task;
}
async function complete(task, actor) {
  let row = (await api(actor, `/tasks/${task.id}`)).checklist[0];
  for (const action of ["SUBMIT", "ACCEPT"]) {
    await api(actor, `/checklist/${row.id}/commands`, {
      action,
      expectedRevision: row.revision,
      idempotencyKey: randomUUID(),
    });
    row = (await api(actor, `/tasks/${task.id}`)).checklist[0];
  }
}
if (process.argv.includes("--history-browser-prep")) {
  const id = f.request.requestId;
  if ((await read(id, "joseph")).capabilities.TRANSFER)
    await command(
      id,
      "joseph",
      "TRANSFER",
      "Explicitly retain responsibility after replacement",
    );
  await command(
    id,
    "joseph",
    "REQUIRE_WORK",
    "Original immutable work requirement explanation",
  );
  const task = await createTask("joseph", id, true);
  await complete(task, "joseph");
  await command(
    id,
    "joseph",
    "ESCALATE",
    "Original immutable first upward explanation",
  );
  await command(
    id,
    "joseph",
    "ESCALATE",
    "Original immutable second upward explanation",
  );
  await command(
    id,
    "john",
    "PROPOSE_RESOLUTION",
    "Original immutable root solution explanation",
  );
  console.log(
    "Prepared final browser history with required work, escalation and solution explanations.",
  );
  process.exit(0);
}
if (process.argv.includes("--complete-browser-work")) {
  const d = await read(f.request.requestId, "john");
  const linked = d.linkedTasks.find((row) => row.requiredForResolution);
  let task = await api("dev", `/tasks/${linked.taskId}`);
  const form = await api("dev", `/task-submissions/${task.id}`);
  await api(
    "dev",
    `/task-submissions/${task.id}`,
    {
      idempotencyKey: randomUUID(),
      expectedRevision: form.expectedRevision,
      task: { assigneeUserIds: [f.accounts.dev.id] },
    },
    200,
    "PATCH",
  );
  await api("dev", `/tasks/${task.id}/assignment-decision`, {
    decision: "ACCEPT",
    expectedRevision: 1,
    idempotencyKey: randomUUID(),
  });
  await complete(task, "dev");
  assert.equal(
    (await read(f.request.requestId, "john")).capabilities.PROPOSE_RESOLUTION,
    true,
  );
  console.log(
    "Browser-created required work completed through normal SUBMIT/ACCEPT; proposal capability enabled.",
  );
  process.exit(0);
}
const id = await createRequest();
const reporteeRequest = await api(
  "dev",
  `/change-requests/tasks/${f.leaf.id}`,
  {
    title: "Reportee raises upward",
    reason: "Parent reportee guidance",
    impactType: "SCOPE",
    proposedChanges: "Clarify",
    idempotencyKey: randomUUID(),
  },
);
const reporteeRaised = await read(reporteeRequest.requestId, "joseph");
assert.equal(reporteeRaised.currentResponsibleUserId, f.accounts.joseph.id);
assert.equal(reporteeRaised.route[0].taskId, f.middle.id);
checks.push(
  "A reportee without an assignee role raises on their task to the parent reportee",
);
await api("john", `/change-requests/${id}`, undefined, 404);
assert.equal(
  (await api("john", "/activity?limit=100")).some(
    (event) => event.resourceId === id,
  ),
  false,
);
await api("outsider", `/change-requests/${id}`, undefined, 404);
await api(
  "requester",
  `/change-requests/${id}/commands`,
  {
    action: "ESCALATE",
    reason: "Unauthorized",
    expectedRevision: 1,
    idempotencyKey: randomUUID(),
  },
  403,
);
await command(id, "dev", "ESCALATE");
await command(id, "joseph", "ESCALATE");
let d = await read(id, "john");
assert.equal(d.route.length, 3);
assert.equal(d.capabilities.ESCALATE, false);
checks.push(
  "One UUID routes through three reportees; unvisited ancestor and outsider cannot read or act",
);
await command(id, "john", "REQUIRE_WORK");
await api(
  "john",
  `/change-requests/${id}/commands`,
  {
    action: "PROPOSE_RESOLUTION",
    reason: "Too early",
    expectedRevision: (await read(id, "john")).revision,
    idempotencyKey: randomUUID(),
  },
  409,
);
const required = await createTask("john", id, true);
const context = await createTask("john", id, false);
d = await read(id, "john");
assert.equal(d.linkedTasks.length, 2);
assert.equal(d.capabilities.PROPOSE_RESOLUTION, false);
const form = await api("john", `/task-submissions/${required.id}`);
assert.equal(form.relatedChangeRequestId, id);
assert.equal(form.requiredForResolution, true);
await api(
  "john",
  `/task-submissions/${required.id}`,
  {
    idempotencyKey: randomUUID(),
    expectedRevision: form.expectedRevision,
    requiredForResolution: false,
  },
  409,
  "PATCH",
);
await complete(required, "john");
d = await read(id, "john");
assert.equal(d.capabilities.PROPOSE_RESOLUTION, true);
assert.equal(
  d.linkedTasks.find((t) => t.taskId === context.id).completed,
  false,
);
checks.push(
  "Required work blocks until normal accepted completion; incomplete context work does not; task links round-trip and cannot downgrade",
);
const transport = createTransport(origin);
transport.accept({
  accessToken: f.accounts.john.token,
  csrfToken: "disposable-http-test",
  expiresIn: 3600,
});
const store = configureStore({
  reducer: { requests },
  middleware: (getDefault) =>
    getDefault({ thunk: { extraArgument: transport } }),
});
const before = await read(id, "john");
await store
  .dispatch(
    sendRequestMessage({
      projectId: f.projectId,
      requestId: id,
      body: {
        body: "A comment does not decide the request",
        expectedRevision: before.revision,
        idempotencyKey: randomUUID(),
      },
    }),
  )
  .unwrap();
assert.equal((await read(id, "john")).revision, before.revision);
assert.equal((await read(id, "john")).status, before.status);
for (const size of [9, 70 * 1024]) {
  const bytes = Uint8Array.from({ length: size }, (_, index) => index % 256);
  const file = new File([bytes], `binary-${size}.bin`, {
    type: "application/octet-stream",
  });
  const result = await store
    .dispatch(
      sendRequestMessage({
        projectId: f.projectId,
        requestId: id,
        body: {
          body: `Binary ${size}`,
          expectedRevision: before.revision,
          idempotencyKey: randomUUID(),
        },
        file,
      }),
    )
    .unwrap();
  const response = await fetch(
    `${origin}${base}/change-requests/files/${result.attachmentId}/content`,
    { headers: { Authorization: `Bearer ${f.accounts.requester.token}` } },
  );
  assert.equal(response.status, 200);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  const denied = await fetch(
    `${origin}${base}/change-requests/files/${result.attachmentId}/content`,
    { headers: { Authorization: `Bearer ${f.accounts.outsider.token}` } },
  );
  assert.ok([403, 404].includes(denied.status));
}
checks.push(
  "Actual frontend message thunk uses JSON/base64 and multipart transports; binary downloads match byte-for-byte; outsider denied; comments preserve status/revision",
);
await command(id, "john", "PROPOSE_RESOLUTION");
assert.equal((await read(id, "joseph")).capabilities.REQUIRE_WORK, true);
await command(
  id,
  "joseph",
  "REQUIRE_WORK",
  "Local implementation is needed before passing the answer down",
);
const localWork = await createTask("joseph", id, true);
assert.equal((await read(id, "joseph")).capabilities.PROPOSE_RESOLUTION, false);
await complete(localWork, "joseph");
await command(id, "joseph", "PROPOSE_RESOLUTION");
checks.push(
  "Receiving reportee can require local work after a higher answer; accepted completion enables proposing downward",
);
await command(id, "dev", "RETURN");
assert.equal((await read(id, "joseph")).workRequired, true);
await command(id, "joseph", "PROPOSE_RESOLUTION");
await command(id, "dev", "PASS_DOWN");
await command(id, "requester", "ACCEPT");
assert.equal((await read(id, "requester")).status, "RESOLVED");
await api(
  "requester",
  `/change-requests/${id}/messages`,
  {
    body: "Final request",
    expectedRevision: (await read(id, "requester")).revision,
    idempotencyKey: randomUUID(),
  },
  409,
);
await command(id, "requester", "REOPEN");
assert.equal((await read(id, "dev")).workRequired, true);
await command(id, "dev", "CLOSE", "No accepted solution is possible");
assert.equal(
  (await read(id, "requester")).closureReason,
  "No accepted solution is possible",
);
checks.push(
  "Solution passes down one level, returns for clarification, only requester accepts; reopening preserves required work; final messaging blocked; closure reason distinct",
);
const race = await createRequest("Concurrent decisions");
const revision = (await read(race, "dev")).revision;
const outcomes = await Promise.all(
  ["CLOSE", "PROPOSE_RESOLUTION"].map((action) =>
    fetch(`${origin}${base}/change-requests/${race}/commands`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${f.accounts.dev.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action,
        reason: "Concurrent command",
        expectedRevision: revision,
        idempotencyKey: randomUUID(),
      }),
    }).then((r) => r.status),
  ),
);
assert.deepEqual(outcomes.sort(), [201, 409]);
checks.push(
  "Conflicting concurrent decisions yield one success and one stale response",
);
await api(
  "dev",
  `/change-requests/${race}/commands`,
  {
    action: "ASSIGN_REVIEWER",
    reason: "Legacy",
    expectedRevision: revision,
    idempotencyKey: randomUUID(),
  },
  400,
);
await api(
  "requester",
  `/change-requests/tasks/${f.leaf.id}`,
  {
    title: "Legacy checklist",
    reason: "Invalid",
    impactType: "SCOPE",
    proposedChanges: "Invalid",
    checklistItemId: f.leaf.checklistId,
    idempotencyKey: randomUUID(),
  },
  400,
);
checks.push("Legacy reviewer command and checklist-origin creation rejected");
const transfer = await createRequest("Explicit takeover");
let leaf = await api("dev", `/tasks/${f.leaf.id}`);
await api("dev", `/tasks/${f.leaf.id}/reportee`, {
  membershipId: f.accounts.joseph.membershipId,
  expectedRevision: leaf.revision,
  idempotencyKey: randomUUID(),
});
assert.equal((await read(transfer, "joseph")).capabilities.TRANSFER, true);
assert.equal(
  (await read(transfer, "dev")).capabilities.PROPOSE_RESOLUTION,
  false,
);
await command(transfer, "joseph", "TRANSFER");
assert.equal(
  (await read(transfer, "joseph")).currentResponsibleUserId,
  f.accounts.joseph.id,
);
checks.push(
  "Live reportee change revokes old authority and requires explicit takeover",
);
const history = await api("requester", "/activity?limit=100");
for (const action of ["REQUIRE_WORK", "ESCALATE", "PROPOSE_RESOLUTION"])
  assert.ok(
    history.some(
      (event) =>
        event.resourceId === id &&
        event.eventType === `CHANGE_REQUEST_${action}` &&
        typeof event.reason === "string" &&
        event.reason.length > 0,
    ),
    `Missing immutable reason for ${action}`,
  );
assert.equal(
  (await api("john", "/change-requests?limit=100")).items.some(
    (row) => row.id === transfer,
  ),
  false,
);
assert.equal(
  (await api("john", "/activity?limit=100")).some(
    (row) => row.resourceId === transfer,
  ),
  false,
);
checks.push(
  "Immutable activity exposes original command reasons; unvisited ancestor cannot read request history/list before pagination, including after reportee changes",
);

await mkdir("docs/qa/change-request-integration-2026-12-03", {
  recursive: true,
});
await writeFile(
  "docs/qa/change-request-integration-2026-12-03/http-results.json",
  JSON.stringify({ passed: true, checks }, null, 2),
);
console.log(JSON.stringify({ passed: true, checks }, null, 2));
