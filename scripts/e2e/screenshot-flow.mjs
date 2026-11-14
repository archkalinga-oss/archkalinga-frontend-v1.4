import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = process.env.PLAYWRIGHT_MODULE
  ? require(process.env.PLAYWRIGHT_MODULE)
  : require("playwright");
const fixture = JSON.parse(
  await readFile("/tmp/archkalinga-screenshot-fixture.json", "utf8"),
);
const origin = "http://localhost:17000";
const out = process.env.E2E_OUTPUT_DIR ?? "docs/qa/screenshot-workflow";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const { expect } = process.env.PLAYWRIGHT_MODULE
  ? require(process.env.PLAYWRIGHT_MODULE + "/test")
  : require("playwright/test");
const manager = await browser.newContext({
  viewport: { width: 1365, height: 980 },
});
const page = await manager.newPage();
const failures = [];
page.setDefaultTimeout(15000);
page.on("pageerror", (error) => failures.push(error.message));
async function login(target, account) {
  await target.goto(`${origin}/login`);

  await target.getByLabel("Email address").fill(account.email);
  await target.getByLabel("Password", { exact: true }).fill(account.password);
  await target.getByRole("button", { name: "Sign in", exact: true }).click();
  await target.waitForURL((url) => !url.pathname.includes("login"));
}
async function api(account, path, options = {}) {
  const response = await fetch(`http://localhost:17014${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${account.token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(`${response.status} ${JSON.stringify(data)}`);
  return data;
}
const base = `/projects/${fixture.projectId}`;
const steps = [];
try {
  // Discovery requires both workspace policy and each person's explicit opt-in.
  const workspace = await api(
    fixture.accounts.john,
    `/workspaces/${fixture.workspaceId}`,
  );
  await api(fixture.accounts.john, `/workspaces/${fixture.workspaceId}`, {
    method: "PATCH",
    body: JSON.stringify({
      expectedRevision: workspace.revision,
      discoveryEnabled: true,
    }),
  });
  for (const account of [fixture.accounts.joseph, fixture.accounts.dev]) {
    const profile = await api(account, "/identity/me", {
      method: "PATCH",
      body: JSON.stringify({ discoveryEnabled: true }),
    });
    assert.equal(profile.discoveryEnabled, true);
  }
  await login(page, fixture.accounts.john);
  await page.goto(`${origin}${base}/tasks`);
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page
    .getByLabel("Task title", { exact: true })
    .fill("Design ceiling — screenshot flow");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  for (const name of ["Joseph — assignee", "Dev — assignee"]) {
    await page
      .getByRole("searchbox", { name: "Search people across the app" })
      .fill(name);
    await page.getByRole("checkbox", { name, exact: true }).check();
  }
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Duration (days)").fill("5");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "ceiling-brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Ceiling starter brief: inspect dimensions and submit a drawing.",
    ),
  });
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Add checklist", exact: true })
    .click();
  await page
    .getByLabel("Checklist title", { exact: true })
    .fill("Check ceiling dimensions");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page
    .getByRole("button", { name: "Add deliverable", exact: true })
    .click();
  await page.getByLabel("Name", { exact: true }).fill("Ceiling drawing");
  await page
    .getByRole("button", { name: "Add checklist", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.screenshot({
    path: `${out}/task-review.png`,
    fullPage: true,
    timeout: 5000,
  });
  await page.getByRole("button", { name: "Create task", exact: true }).click();
  await page.waitForURL(new RegExp(`${base}/tasks/[^/?]+$`));
  const taskId = new URL(page.url()).pathname.split("/").at(-1);
  const detail = await api(fixture.accounts.john, `${base}/tasks/${taskId}`);
  assert.equal(detail.checklist.length, 1);
  // Task details include selected memberships; consent status determines access.
  assert.deepEqual(
    [...detail.assigneeMembershipIds].sort(),
    [
      fixture.accounts.joseph.membershipId,
      fixture.accounts.dev.membershipId,
    ].sort(),
  );
  const assignmentRequests = await api(
    fixture.accounts.john,
    `${base}/assignment-requests?taskId=${taskId}`,
  );
  assert.deepEqual(
    assignmentRequests.items
      .map(({ displayName, status }) => ({ displayName, status }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName)),
    [
      { displayName: "Dev — assignee", status: "PENDING" },
      { displayName: "Joseph — assignee", status: "PENDING" },
    ],
  );
  await page.getByRole("tab", { name: "People", exact: true }).click();
  const consentStatus = page.getByRole("region", {
    name: "Assignment consent status",
  });
  await expect(
    consentStatus.getByText("Joseph — assignee · Pending acceptance", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    consentStatus.getByText("Dev — assignee · Pending acceptance", {
      exact: true,
    }),
  ).toBeVisible();
  steps.push(
    "Manager searches discoverable profiles and creates pending assignment requests before recipients accept responsibility.",
  );
  await writeFile(
    "/tmp/archkalinga-screenshot-task.json",
    JSON.stringify({ taskId, checklistId: detail.checklist[0].id }),
  );
  await page
    .getByRole("tab", { name: "Task Information", exact: true })
    .click();
  await page.screenshot({
    path: `${out}/manager-task.png`,
    fullPage: true,
    timeout: 5000,
  });
  const assigneeContext = await browser.newContext({
    viewport: { width: 1365, height: 980 },
  });
  const assignee = await assigneeContext.newPage();
  assignee.setDefaultTimeout(15000);
  assignee.on("pageerror", (error) => failures.push(error.message));
  await login(assignee, fixture.accounts.joseph);
  async function acceptAssignment(target, account) {
    const inbox = await api(account, `${base}/assignment-requests`);
    assert.equal(
      inbox.items.find((request) => request.taskId === taskId)?.status,
      "PENDING",
    );
    await target
      .getByRole("link", { name: "Inbox", exact: true })
      .first()
      .click();
    await target.waitForURL(`${origin}/notifications`);
    const requestRow = target.getByRole("article").filter({
      hasText: "Design ceiling — screenshot flow · Pending acceptance",
    });
    await expect(requestRow).toHaveCount(1);
    const decisionResponse = target.waitForResponse(
      (response) =>
        response
          .url()
          .endsWith(`${base}/tasks/${taskId}/assignment-decision`) &&
        response.request().method() === "POST",
    );
    await requestRow
      .getByRole("button", { name: "Accept task", exact: true })
      .click();
    const decision = await decisionResponse;
    assert.equal(decision.status(), 201);
    assert.equal((await decision.json()).status, "ACCEPTED");
    const acceptedRequests = await api(
      fixture.accounts.john,
      `${base}/assignment-requests?taskId=${taskId}`,
    );
    assert.equal(
      acceptedRequests.items.find(
        (request) =>
          request.id ===
          inbox.items.find((offer) => offer.taskId === taskId)?.id,
      )?.status,
      "ACCEPTED",
    );
    // Acceptance invalidates authorized views, including the notification list.
    await target.goto(`${origin}${base}/tasks/${taskId}`);
    await expect(
      target.getByRole("heading", {
        name: "Design ceiling — screenshot flow",
        exact: true,
      }),
    ).toBeVisible();
  }
  await acceptAssignment(assignee, fixture.accounts.joseph);
  const devContext = await browser.newContext();
  const dev = await devContext.newPage();
  dev.setDefaultTimeout(15000);
  dev.on("pageerror", (error) => failures.push(error.message));
  await login(dev, fixture.accounts.dev);
  await acceptAssignment(dev, fixture.accounts.dev);
  await devContext.close();
  const acceptedTask = await api(
    fixture.accounts.john,
    `${base}/tasks/${taskId}`,
  );
  assert.deepEqual(
    [...acceptedTask.assigneeMembershipIds].sort(),
    [
      fixture.accounts.joseph.membershipId,
      fixture.accounts.dev.membershipId,
    ].sort(),
  );
  steps.push(
    "Both recipients accept through their notification inbox before becoming task assignees.",
  );
  await assignee
    .getByRole("heading", {
      name: "Design ceiling — screenshot flow",
      exact: true,
    })
    .waitFor();
  assert.equal(
    await assignee
      .getByRole("button", { name: "Edit task", exact: true })
      .count(),
    0,
  );
  const checklistUrl = `${origin}${base}/tasks/${taskId}/checklists/${detail.checklist[0].id}`;
  async function openChecklist(target) {
    if (
      new URL(target.url()).pathname.endsWith(
        `/checklists/${detail.checklist[0].id}`,
      )
    ) {
      await target.locator(`a[href="${base}/tasks/${taskId}"]`).first().click();
    }
    await target
      .locator(
        `a[href="${base}/tasks/${taskId}/checklists/${detail.checklist[0].id}"]`,
      )
      .first()
      .click();
  }
  await openChecklist(assignee);
  await assignee
    .getByRole("button", { name: "Start work", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await api(fixture.accounts.joseph, `${base}/tasks/${taskId}`))
          .checklist[0].effectiveStage,
    )
    .toBe("IN_PROGRESS");
  await assignee.getByRole("tab", { name: /Files & deliverables/ }).click();
  await assignee
    .getByRole("heading", { name: "ceiling-brief.txt", exact: true })
    .waitFor();
  const starter = assignee.getByRole("article").filter({
    has: assignee.getByRole("heading", {
      name: "ceiling-brief.txt",
      exact: true,
    }),
  });
  await starter
    .getByRole("button", { name: "Preview file", exact: true })
    .click();
  await assignee
    .getByText(
      "Ceiling starter brief: inspect dimensions and submit a drawing.",
      { exact: true },
    )
    .waitFor();
  await assignee
    .getByRole("button", { name: "Close dialog", exact: true })
    .click();
  const downloadPromise = assignee.waitForEvent("download");
  await starter
    .getByRole("button", { name: "Download file", exact: true })
    .click();
  const download = await downloadPromise;
  assert.equal(
    await readFile(await download.path(), "utf8"),
    "Ceiling starter brief: inspect dimensions and submit a drawing.",
  );
  steps.push(
    "Assignee sees assigned work without manager editing controls and previews/downloads the exact starter file.",
  );
  await assignee.screenshot({
    path: `${out}/assignee-files.png`,
    fullPage: true,
    timeout: 5000,
  });
  const output = assignee.getByRole("article").filter({
    has: assignee.getByRole("heading", {
      name: "Ceiling drawing",
      exact: true,
    }),
  });
  await output.locator('input[type="file"]').setInputFiles({
    name: "ceiling-v1.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("First ceiling drawing: dimensions need review."),
  });
  await output.getByText("ceiling-v1.txt", { exact: true }).waitFor();
  await assignee
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await assignee
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await api(fixture.accounts.john, `${base}/tasks/${taskId}`))
          .checklist[0].effectiveStage,
    )
    .toBe("IN_REVIEW");
  const pending = await api(fixture.accounts.john, `${base}/tasks/${taskId}`);
  assert.notEqual(pending.percent, 100);
  steps.push(
    "Assignee starts work, uploads a deliverable and submits for review; submission does not complete the task.",
  );
  await openChecklist(page);
  await page
    .getByRole("button", { name: "Preview evidence", exact: true })
    .click();
  await page
    .getByText("First ceiling drawing: dimensions need review.", {
      exact: true,
    })
    .waitFor();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page
    .getByRole("button", { name: "Request changes", exact: true })
    .click();
  assert.equal(
    await page
      .getByRole("button", { name: "Request changes", exact: true })
      .isEnabled(),
    false,
  );
  await page
    .getByLabel("What needs to change", { exact: true })
    .fill("Please add the missing beam dimensions.");
  await page.screenshot({
    path: `${out}/request-changes.png`,
    fullPage: true,
    timeout: 5000,
  });
  await page
    .getByRole("button", { name: "Request changes", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await api(fixture.accounts.john, `${base}/tasks/${taskId}`))
          .checklist[0].effectiveStage,
    )
    .toBe("IN_PROGRESS");
  await openChecklist(assignee);
  await assignee
    .getByText("Please add the missing beam dimensions.", { exact: false })
    .first()
    .waitFor();
  await assignee.getByRole("tab", { name: /Files & deliverables/ }).click();
  const correctedOutput = assignee.getByRole("article").filter({
    has: assignee.getByRole("heading", {
      name: "Ceiling drawing",
      exact: true,
    }),
  });
  await correctedOutput.locator('input[type="file"]').setInputFiles({
    name: "ceiling-v2.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Corrected ceiling drawing: beam dimensions included."),
  });
  await correctedOutput.getByText("ceiling-v2.txt", { exact: true }).waitFor();
  await assignee
    .getByRole("button", { name: "Resubmit for review", exact: true })
    .click();
  await assignee
    .getByLabel("Correction summary (optional)", { exact: true })
    .fill("Added the missing beam dimensions.");
  await assignee
    .getByRole("button", { name: "Resubmit for review", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await api(fixture.accounts.john, `${base}/tasks/${taskId}`))
          .checklist[0].effectiveStage,
    )
    .toBe("IN_REVIEW");
  steps.push(
    "Reportee previews captured evidence and requests changes with required feedback; assignee sees that feedback, uploads a new version and resubmits.",
  );
  await openChecklist(page);
  await page
    .getByText("Ceiling drawing · ceiling-v2.txt", { exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Preview evidence", exact: true })
    .first()
    .click();
  await page
    .getByText("Corrected ceiling drawing: beam dimensions included.", {
      exact: true,
    })
    .waitFor();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page
    .getByRole("button", { name: "Accept and mark done", exact: true })
    .click();
  await page
    .getByLabel("Review note (optional)", { exact: true })
    .fill("Dimensions verified.");
  await page
    .getByRole("button", { name: "Accept and mark done", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await api(fixture.accounts.john, `${base}/tasks/${taskId}`)).percent,
    )
    .toBe(100);
  const history = await api(
    fixture.accounts.john,
    `${base}/checklist/${detail.checklist[0].id}/history`,
  );
  assert.equal(history.length, 2);
  const firstAttempt = history.find((row) => row.attemptNumber === 1);
  const secondAttempt = history.find((row) => row.attemptNumber === 2);
  assert.equal(firstAttempt.outcome, "REJECTED");
  assert.equal(secondAttempt.outcome, "ACCEPTED");
  assert.notEqual(
    firstAttempt.evidence[0].attachmentId,
    secondAttempt.evidence[0].attachmentId,
  );
  assert.equal(firstAttempt.evidence[0].fileName, "ceiling-v1.txt");
  assert.equal(secondAttempt.evidence[0].fileName, "ceiling-v2.txt");
  await openChecklist(assignee);
  await assignee
    .getByText("The submitted work was accepted.", { exact: false })
    .waitFor();
  assert.equal(
    await assignee
      .getByRole("button", { name: "Reopen for work", exact: true })
      .count(),
    0,
  );
  await assignee.screenshot({
    path: `${out}/assignee-accepted.png`,
    fullPage: true,
    timeout: 5000,
  });
  await page.locator(`a[href="${base}/tasks/${taskId}"]`).first().click();
  await page.getByText("100% complete", { exact: true }).waitFor();
  await page.screenshot({
    path: `${out}/completed-task.png`,
    fullPage: true,
    timeout: 5000,
  });
  steps.push(
    "Reportee accepts corrected evidence; checklist completes, task reaches 100%, assignee sees acceptance and cannot reopen accepted work; both file versions stay attached to their original attempts.",
  );
  const formBefore = await api(
    fixture.accounts.john,
    `${base}/task-submissions/${taskId}`,
  );
  await page.getByRole("button", { name: "Edit task", exact: true }).click();
  await expect(page.getByLabel("Task title", { exact: true })).toHaveValue(
    "Design ceiling — screenshot flow",
  );
  await page
    .getByLabel("Task title", { exact: true })
    .fill("Design ceiling — accepted");
  await page.getByRole("button", { name: "Review task", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page
    .getByRole("heading", { name: "Design ceiling — accepted", exact: true })
    .waitFor();
  const formAfter = await api(
    fixture.accounts.john,
    `${base}/task-submissions/${taskId}`,
  );
  assert.deepEqual(formAfter.checklists, formBefore.checklists);
  assert.deepEqual(formAfter.starterDocuments, formBefore.starterDocuments);
  steps.push(
    "Manager edits task metadata through the shared form without changing accepted checklist definitions, revisions or starter documents.",
  );
  await page.getByRole("link", { name: "Tasks", exact: true }).first().click();
  await page.getByRole("link", { name: "Kanban", exact: true }).click();
  await page
    .getByText("Check ceiling dimensions", { exact: true })
    .first()
    .waitFor();
  await expect(
    page.getByRole("region", { name: "Kanban columns" }),
  ).toHaveAttribute("aria-busy", "false");
  const acceptedCard = page.locator(
    `[data-board-card-title="${detail.checklist[0].id}"]`,
  );
  await acceptedCard.scrollIntoViewIfNeeded();
  const doneColumn = acceptedCard.locator(
    "xpath=ancestor::*[@data-board-column][1]",
  );
  assert.match(await doneColumn.innerText(), /Done/);
  await page.screenshot({
    path: `${out}/completed-board.png`,
    fullPage: true,
    timeout: 5000,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(checklistUrl);
  await page
    .getByText("The submitted work was accepted.", { exact: false })
    .waitFor();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: `${out}/mobile-accepted.png`,
    fullPage: true,
    timeout: 5000,
  });
  const temporaryParent = await api(
    fixture.accounts.john,
    `${base}/task-submissions`,
    {
      method: "POST",
      body: JSON.stringify({
        idempotencyKey: randomUUID(),
        task: { title: "Temporary parent" },
      }),
    },
  );
  const temporaryTask = await api(
    fixture.accounts.john,
    `${base}/task-submissions`,
    {
      method: "POST",
      body: JSON.stringify({
        idempotencyKey: randomUUID(),
        task: { title: "Temporary empty task" },
      }),
    },
  );
  await page.setViewportSize({ width: 1365, height: 980 });
  await page.goto(`${origin}${base}/tasks/${temporaryTask.receipt.taskId}`);
  await page.getByRole("button", { name: "Task options", exact: true }).click();
  await page.getByRole("menuitem", { name: "Move task", exact: true }).click();
  await page
    .getByRole("combobox", { name: "New parent task", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Temporary parent", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Move task", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (
          await api(
            fixture.accounts.john,
            `${base}/tasks/${temporaryTask.receipt.taskId}`,
          )
        ).parentTaskId,
    )
    .toBe(temporaryParent.receipt.taskId);
  // Wait for the UI's refreshed task revision before issuing another command.
  await expect(
    page.getByRole("link", { name: "Temporary parent", exact: true }),
  ).toHaveAttribute("href", `${base}/tasks/${temporaryParent.receipt.taskId}`);
  await page.getByRole("button", { name: "Task options", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Delete task", exact: true })
    .click();
  await page.getByText("Delete this empty task?", { exact: false }).waitFor();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete task", exact: true })
    .click();
  await page.waitForURL((url) => url.pathname === `${base}/tasks`);
  const deleted = await fetch(
    `http://localhost:17014${base}/tasks/${temporaryTask.receipt.taskId}`,
    { headers: { Authorization: `Bearer ${fixture.accounts.john.token}` } },
  );
  assert.equal(deleted.status, 404);
  steps.push(
    "Manager moves a separate empty task through its explicit action and deletes that empty task with an accurate confirmation; accepted work is untouched.",
  );
  const recoveryContext = await browser.newContext();
  await recoveryContext.route("**/identity/sessions/bootstrap", (route) =>
    route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: { code: "TOO_MANY_AUTH_REQUESTS" } }),
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
      },
    }),
  );
  const recoveryPage = await recoveryContext.newPage();
  await recoveryPage.goto(`${origin}/login`);
  await recoveryPage
    .getByRole("heading", {
      name: "We couldn’t reopen your session",
      exact: true,
    })
    .waitFor();
  assert.equal(
    await recoveryPage
      .getByRole("button", { name: "Sign in", exact: true })
      .count(),
    0,
  );
  await recoveryContext.unroute("**/identity/sessions/bootstrap");
  await recoveryPage
    .getByRole("button", { name: "Retry connection", exact: true })
    .click();
  await recoveryPage
    .getByRole("button", { name: "Sign in", exact: true })
    .waitFor();
  steps.push(
    "A simulated temporary authentication rate limit offers Retry connection; retry rechecks the real service before showing sign-in for the anonymous session.",
  );
  await recoveryContext.close();
  assert.deepEqual(failures, []);
  await writeFile(
    `${out}/results.json`,
    JSON.stringify(
      {
        steps,
        browserErrors: failures,
        taskProgress: 100,
        attempts: history.map((row) => ({
          attempt: row.attemptNumber,
          outcome: row.outcome,
          files: row.evidence.map((file) => file.fileName),
        })),
      },
      null,
      2,
    ) + "\n",
  );
  console.log(JSON.stringify({ steps, failures }, null, 2));
} catch (error) {
  for (const [index, context] of browser.contexts().entries())
    for (const target of context.pages()) {
      await target
        .screenshot({
          path: `${out}/failure-${index}.png`,
          fullPage: true,
          timeout: 5000,
        })
        .catch(() => {});
      await writeFile(
        `/tmp/archkalinga-screenshot-browser-${index}.txt`,
        target.url() + "\n" + (await target.locator("body").innerText()),
      );
    }
  await writeFile(
    "/tmp/archkalinga-screenshot-browser.txt",
    await page.locator("body").innerText(),
  );
  console.log("BROWSER_ERRORS", failures);
  throw error;
} finally {
  await browser.close();
}
