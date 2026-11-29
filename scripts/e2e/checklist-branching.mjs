// Requires test:e2e:fixture and an isolated frontend on port 17000 using API port 17014.
// Uses only disposable fixture accounts/data; saves assertions and a screenshot under E2E_OUTPUT_DIR.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "playwright/test";
const fixture = JSON.parse(
  await readFile("/tmp/archkalinga-screenshot-fixture.json", "utf8"),
);
const origin = "http://localhost:17000";
const base = `/projects/${fixture.projectId}`;
const account = fixture.accounts.john;
const out =
  process.env.E2E_OUTPUT_DIR ?? "/tmp/archkalinga-checklist-branching";
await mkdir(out, { recursive: true });
async function api(route, body, method = "POST") {
  const response = await fetch(`http://localhost:17014${route}`, {
    method: body ? method : "GET",
    headers: {
      Authorization: `Bearer ${account.token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  assert.equal(
    response.ok,
    true,
    `${response.status}: ${JSON.stringify(data)}`,
  );
  return data;
}
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const failures = [];
const writes = [];
page.on("pageerror", (e) => failures.push(e.message));
await page.exposeFunction("captureBranchWrite", (entry) => writes.push(entry));
await page.addInitScript(() => {
  const original = window.fetch;
  window.fetch = async function (input, init) {
    const request = new Request(
      input instanceof Request ? input.clone() : input,
      init,
    );
    if (
      ["POST", "PATCH"].includes(request.method) &&
      request.url.includes("/task-submissions")
    ) {
      const text = await request.clone().text();
      if (text)
        await window.captureBranchWrite({
          method: request.method,
          body: JSON.parse(text),
        });
    }
    return original.call(this, input, init);
  };
});

try {
  const profile = await api("/identity/me");
  await api("/identity/me", { discoveryEnabled: true }, "PATCH");
  const workspace = await api(`/workspaces/${fixture.workspaceId}`);
  await api(
    `/workspaces/${fixture.workspaceId}`,
    { expectedRevision: workspace.revision, discoveryEnabled: true },
    "PATCH",
  );
  const root = await api(`${base}/task-submissions`, {
    idempotencyKey: randomUUID(),
    task: { title: "Branching E2E root", assigneeUserIds: [profile.id] },
    checklists: [{ localId: "root-source", title: "Root source checklist" }],
  });
  async function accept(taskId) {
    let detail = await api(`${base}/tasks/${taskId}`);
    if (!detail.capabilities.canExecute) {
      const offers = await api(`${base}/assignment-requests?taskId=${taskId}`);
      const offer = offers.items.find(
        (item) => item.taskId === taskId && item.status === "PENDING",
      );
      assert.ok(offer, "Pending self assignment exists");
      await api(`${base}/tasks/${taskId}/assignment-decision`, {
        decision: "ACCEPT",
        expectedRevision: offer.revision,
        idempotencyKey: randomUUID(),
      });
      detail = await api(`${base}/tasks/${taskId}`);
    }
    assert.equal(detail.capabilities.canExecute, true);
    return detail;
  }
  const rootTask = await accept(root.receipt.taskId);
  await page.goto(`${origin}/login`);
  await page.getByLabel("Email address", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => !url.pathname.includes("login"));
  async function branch(
    parent,
    source,
    title,
    checklistTitle,
    fromBoard = false,
  ) {
    if (fromBoard) {
      await page.goto(`${origin}${base}/tasks?view=board`);
      await page
        .getByRole("button", {
          name: `Workflow actions for ${source.title}`,
          exact: true,
        })
        .click();
    } else {
      await page.goto(
        `${origin}${base}/tasks/${parent.id}/checklists/${source.id}`,
      );
      await page
        .getByRole("button", { name: "Checklist definition actions" })
        .click();
    }
    await expect(
      page.getByRole("menuitem", { name: "Add child task", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("menuitem", { name: "Add child task", exact: true })
      .click();
    await expect(page.getByLabel("Task title", { exact: true })).toHaveValue(
      "",
    );
    await page.getByLabel("Task title", { exact: true }).fill(title);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("searchbox", { name: "Search people across the app" })
      .fill("John");
    await page
      .getByRole("checkbox", { name: "John — reportee", exact: true })
      .check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("button", { name: "Add checklist", exact: true })
      .click();
    await page
      .getByLabel("Checklist title", { exact: true })
      .fill(checklistTitle);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page
      .getByRole("button", { name: "Add checklist", exact: true })
      .click();
    if (fromBoard) {
      await page
        .getByRole("button", { name: "Add checklist", exact: true })
        .click();
      await page
        .getByLabel("Checklist title", { exact: true })
        .fill("Second executable leaf");
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await page.getByRole("button", { name: "Next", exact: true }).click();
      await page
        .getByRole("button", { name: "Add checklist", exact: true })
        .click();
    }
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith(`${base}/task-submissions`) &&
        response.request().method() === "POST",
    );
    await page
      .getByRole("button", { name: "Create task", exact: true })
      .click();
    const response = await responsePromise;
    assert.equal(response.ok(), true, await response.text());
    const created = await response.json();
    const childId = created.receipt.taskId;
    await page.waitForURL(`${origin}${base}/tasks/${childId}`);
    const child = await accept(childId);
    const refreshedParent = await api(`${base}/tasks/${parent.id}`);
    assert.equal(child.parentTaskId, parent.id);
    assert.equal(
      refreshedParent.checklist.find((item) => item.id === source.id)
        .linkedChildTaskId,
      childId,
    );
    const sent = writes.at(-1).body;
    assert.equal("parentTaskId" in sent.task, false);
    assert.deepEqual(sent.branchFrom, {
      checklistItemId: source.id,
      expectedRevision: source.revision,
    });
    assert.ok(sent.checklists.length);
    return child;
  }
  const child = await branch(
    rootTask,
    rootTask.checklist[0],
    "Branching E2E child",
    `Child source checklist ${randomUUID()}`,
  );
  const grandchild = await branch(
    child,
    child.checklist[0],
    "Branching E2E grandchild",
    "Grandchild executable work",
    true,
  );
  await page.reload();
  await page
    .getByRole("button", { name: "Edit all details", exact: true })
    .click();
  await page
    .getByLabel("Task title", { exact: true })
    .fill("Branching E2E grandchild edited");
  const savedResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith(`${base}/task-submissions/${grandchild.id}`) &&
      response.request().method() === "PATCH",
  );
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  assert.equal((await savedResponse).ok(), true);
  await expect(
    page.getByRole("heading", {
      name: "Branching E2E grandchild edited",
      exact: true,
    }),
  ).toBeVisible();
  const edited = await api(`${base}/tasks/${grandchild.id}`);
  assert.equal(edited.parentTaskId, child.id);
  assert.equal(
    (await api(`${base}/tasks/${child.id}`)).parentTaskId,
    rootTask.id,
  );
  const patch = writes.at(-1).body;
  assert.equal("taskId" in patch, false);
  assert.equal("parentTaskId" in patch.task, false);
  assert.equal(patch.branchFrom.checklistItemId, child.checklist[0].id);
  await page.screenshot({
    path: `${out}/edited-grandchild.png`,
    fullPage: true,
  });
  await page.goto(
    `${origin}${base}/tasks/${rootTask.id}/checklists/${rootTask.checklist[0].id}`,
  );
  await expect(
    page.getByRole("button", { name: "Checklist definition actions" }),
  ).toHaveCount(0);
  // Recursive progress and schedule assertions use the real backend and rendered sources.
  const sourcePairs = [
    [rootTask.id, rootTask.checklist[0].id],
    [child.id, child.checklist[0].id],
  ];
  const sources = sourcePairs.map(([, id]) => id);
  const leafTaskId = grandchild.id;
  const leaves = (await api(`${base}/tasks/${leafTaskId}`)).checklist;
  assert.equal(leaves.length, 2);
  const scheduleBeforeWorkflow = await api(`${base}/schedule/gantt`);
  async function command(itemId, action, note) {
    const item = (await api(`${base}/tasks/${leafTaskId}`)).checklist.find(
      (row) => row.id === itemId,
    );
    return api(`${base}/checklist/${itemId}/commands`, {
      action,
      expectedRevision: item.revision,
      idempotencyKey: randomUUID(),
      ...(note ? { note } : {}),
    });
  }
  async function checkProgress(stage, percent) {
    for (const id of [rootTask.id, child.id, leafTaskId]) {
      const task = await api(`${base}/tasks/${id}`);
      assert.equal(task.stage, stage);
      assert.equal(task.percent, percent);
      if (id !== leafTaskId) {
        const source = task.checklist[0];
        assert.deepEqual(source.progress, { stage, percent });
        assert.equal(source.effectiveStage, stage);
        assert.equal(source.statusId, null);
        assert.ok(source.capabilities.every((cap) => !cap.allowed));
      }
    }
  }
  for (const leaf of leaves) await command(leaf.id, "MOVE");
  for (const leaf of leaves) await command(leaf.id, "SUBMIT");
  await command(leaves[0].id, "ACCEPT");
  await checkProgress("IN_REVIEW", 50);
  await page.goto(
    `${origin}${base}/tasks/${rootTask.id}/checklists/${sources[0]}`,
  );
  await expect(page.getByText("50% complete", { exact: false })).toBeVisible();
  await expect(
    page.getByText(
      "This checklist summarizes linked child work and is read-only.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Checklist definition actions" }),
  ).toHaveCount(0);
  await page.screenshot({
    path: `${out}/recursive-progress.png`,
    fullPage: true,
  });
  await command(leaves[1].id, "ACCEPT");
  await checkProgress("DONE", 100);
  await command(leaves[0].id, "REOPEN", "Verify descendant reopening");
  await checkProgress("IN_PROGRESS", 50);
  assert.equal(
    (await api(`${base}/schedule/gantt`)).runId,
    scheduleBeforeWorkflow.runId,
    "workflow does not create a schedule run",
  );
  async function rejected(route, body, method = "POST", code) {
    const response = await fetch(`http://localhost:17014${route}`, {
      method,
      headers: {
        Authorization: `Bearer ${account.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, 409, JSON.stringify(data));
    assert.equal(data.error.code, code);
  }
  for (const [ownerId, sourceId] of sourcePairs) {
    const source = (await api(`${base}/tasks/${ownerId}`)).checklist.find(
      (row) => row.id === sourceId,
    );
    for (const action of [
      "MOVE",
      "PLACE",
      "SUBMIT",
      "ACCEPT",
      "REJECT",
      "WITHDRAW",
      "REOPEN",
    ])
      await rejected(
        `${base}/checklist/${sourceId}/commands`,
        {
          action,
          expectedRevision: source.revision,
          idempotencyKey: randomUUID(),
          note: "Source must remain read-only",
        },
        "POST",
        "BRANCHED_SOURCE_NOT_EXECUTABLE",
      );
    await rejected(
      `${base}/schedule/items/checklist/${sourceId}`,
      {
        durationDays: 5,
        expectedRevision: source.revision,
        idempotencyKey: randomUUID(),
        reason: "Source must remain read-only",
        earliestStartDate: null,
        manualStartDate: null,
        manualFinishDate: null,
      },
      "PUT",
      "BRANCHED_SOURCE_READ_ONLY",
    );
  }
  async function override(id, kind, durationDays) {
    const task = await api(
      `${base}/tasks/${kind === "task" ? id : leafTaskId}`,
    );
    const target =
      kind === "task" ? task : task.checklist.find((row) => row.id === id);
    return api(
      `${base}/schedule/items/${kind}/${id}`,
      {
        durationDays,
        expectedRevision: target.revision,
        idempotencyKey: randomUUID(),
        reason: "Recursive scheduling E2E",
        earliestStartDate: null,
        manualStartDate: null,
        manualFinishDate: null,
      },
      "PUT",
    );
  }
  await override(leaves[0].id, "checklist", 5);
  const grown = await api(`${base}/schedule/gantt`);
  assert.equal(grown.algorithmVersion, "working-day-cpm/2");
  const row = (projection, id) => {
    const value = projection.items.find((item) => item.id === id);
    assert.ok(value, `Scheduled row ${id}`);
    return value;
  };
  assert.ok(
    row(grown, rootTask.id).earlyFinish >
      row(scheduleBeforeWorkflow, rootTask.id).earlyFinish,
    "calculated parent envelope grows",
  );
  for (const id of [...sources, rootTask.id, child.id, grandchild.id]) {
    assert.equal(
      row(grown, id).earlyFinish,
      row(grown, leaves[0].id).earlyFinish,
    );
    assert.equal(row(grown, id).critical, true);
    assert.equal(row(grown, id).totalFloatDays, 0);
  }
  const competitor = await api(`${base}/task-submissions`, {
    idempotencyKey: randomUUID(),
    task: { title: "Independent longer critical path", durationDays: 12 },
  });
  const longer = await api(`${base}/schedule/gantt`);
  assert.equal(row(longer, competitor.receipt.taskId).critical, true);
  assert.equal(row(longer, rootTask.id).critical, false);
  await override(competitor.receipt.taskId, "task", 1);
  const shorter = await api(`${base}/schedule/gantt`);
  assert.equal(row(shorter, rootTask.id).critical, true);
  assert.equal(row(shorter, competitor.receipt.taskId).critical, false);
  const historical = await api(`${base}/schedule/gantt?runId=${grown.runId}`);
  assert.deepEqual(
    historical.items,
    grown.items,
    "historic calculation remains stable",
  );
  await page.goto(`${origin}${base}/tasks?view=gantt`);
  await expect(
    page.getByText("rows containing critical work", { exact: false }),
  ).toBeVisible();
  await page.screenshot({
    path: `${out}/recursive-schedule.png`,
    fullPage: true,
  });
  await page.goto(`${origin}${base}/tasks/${rootTask.id}`);
  await page
    .getByRole("button", { name: "Edit all details", exact: true })
    .click();
  await page.getByRole("button", { name: "Checklists", exact: true }).click();
  const sourceCard = page
    .locator(".package-card")
    .filter({ hasText: "Root source checklist" });
  await expect(
    sourceCard.getByRole("button", { name: "Edit", exact: true }),
  ).toBeDisabled();
  await expect(
    sourceCard.getByRole("button", { name: "Remove checklist 1", exact: true }),
  ).toBeDisabled();
  await page.screenshot({
    path: `${out}/read-only-source-wizard.png`,
    fullPage: true,
  });
  assert.deepEqual(failures, []);
  await writeFile(
    `${out}/results.json`,
    JSON.stringify(
      {
        passed: true,
        root: rootTask.id,
        child: child.id,
        grandchild: grandchild.id,
        writes,
        checks: [
          "root checklist creates linked child",
          "child checklist creates linked grandchild",
          "blank branch metadata",
          "editable payload omits ancestry",
          "grandchild edit retains parent and source",
          "branched source cannot branch twice",
          "recursive partial progress and reopening",
          "source workflow and placement rejected",
          "source schedule override rejected",
          "calculated ancestor envelope grows with leaf",
          "critical path switches with competing path",
          "historical Gantt remains stable",
          "source wizard edits disabled",
          "no browser errors",
        ],
      },
      null,
      2,
    ),
  );
  console.log(`Branching end-to-end passed. Evidence: ${out}`);
} catch (error) {
  await page
    .screenshot({ path: `${out}/failure.png`, fullPage: true })
    .catch(() => {});
  console.error(
    await page
      .locator("body")
      .innerText()
      .catch(() => ""),
  );
  throw error;
} finally {
  await browser.close();
}
