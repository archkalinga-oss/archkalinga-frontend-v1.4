// Real-backend follow-up to screenshot-flow.mjs, using only its disposable fixture.
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium, expect } from "playwright/test";
const fixture = JSON.parse(
  await readFile("/tmp/archkalinga-screenshot-fixture.json", "utf8"),
);
const { taskId, checklistId } = JSON.parse(
  await readFile("/tmp/archkalinga-screenshot-task.json", "utf8"),
);
const origin = "http://localhost:17000";
const base = `/projects/${fixture.projectId}`;
const taskPath = `${base}/tasks/${taskId}`;
const out = "docs/qa/workflow-improvements";
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1365, height: 980 } });
let liveConnections = 0;
page.on("request", (request) => {
  if (request.url().endsWith("/notifications/events")) liveConnections++;
});
const proposalTitle = `Ceiling scope clarification ${Date.now()}`;
const errors = [],
  steps = [];
page.on("pageerror", (error) => errors.push(error.message));
async function api(path, account = fixture.accounts.john) {
  const response = await fetch(`http://localhost:17014${path}`, {
    headers: { Authorization: `Bearer ${account.token}` },
  });
  assert.equal(response.ok, true, `${path}: ${response.status}`);
  return response.json();
}
async function login(target, account) {
  await target.goto(`${origin}/login`);
  await target.getByLabel("Email address").fill(account.email);
  await target.getByLabel("Password", { exact: true }).fill(account.password);
  await target.getByRole("button", { name: "Sign in", exact: true }).click();
  await target.waitForURL((url) => !url.pathname.includes("login"));
}
async function board(target) {
  await target
    .getByRole("link", { name: "Tasks", exact: true })
    .first()
    .click();
  await target.getByRole("link", { name: "Kanban", exact: true }).click();
  await expect(
    target.getByRole("region", { name: "Kanban columns" }),
  ).toHaveAttribute("aria-busy", "false");
  await expect(
    target.locator(`[data-board-card-title="${checklistId}"]`),
  ).toBeVisible();
}
async function menu(target, option) {
  const card = target.getByRole("article").filter({
    has: target.locator(`[data-board-card-title="${checklistId}"]`),
  });
  await card
    .getByRole("button", {
      name: "Workflow actions for Check ceiling dimensions",
      exact: true,
    })
    .click();
  await target.getByRole("menuitem", { name: option, exact: true }).click();
}
async function stage(value) {
  await expect
    .poll(
      async () =>
        (await api(`${base}/tasks/${taskId}`)).checklist.find(
          (row) => row.id === checklistId,
        ).effectiveStage,
    )
    .toBe(value);
}
try {
  await login(page, fixture.accounts.john);
  await page.goto(`${origin}${taskPath}`);
  // A fresh document performs session and live-stream authorization reconciliation.
  await page.waitForTimeout(1000);
  await page
    .getByRole("link", { name: "Browse task documents", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Expected checklist outputs",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "ceiling-brief.txt", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Ceiling drawing", { exact: true }),
  ).toBeVisible();
  assert.equal(new URL(page.url()).searchParams.get("task"), taskId);
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Expected checklist outputs",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Preview file", exact: true }).first(),
  ).toBeVisible();
  const connectionsAfterReload = liveConnections;
  await page.screenshot({ path: `${out}/task-documents.png`, fullPage: true });
  steps.push(
    "Project Documents retains task context on reload and includes starter files, references and checklist outputs.",
  );

  await page
    .getByRole("link", { name: "Change requests", exact: true })
    .first()
    .click();
  await page
    .getByRole("combobox", { name: "Task to change", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Design ceiling — accepted", exact: true })
    .click();
  await page
    .getByRole("link", {
      name: "Propose a change for this task →",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Change requests",
    exact: true,
  });
  await dialog
    .getByRole("button", { name: "Propose a change", exact: true })
    .click();
  await dialog.getByLabel("Title", { exact: true }).fill(proposalTitle);
  await dialog
    .getByLabel("Reason", { exact: true })
    .fill("Clarify the inspection scope before the next work round.");
  await dialog
    .locator('[contenteditable="true"][aria-label="Proposed changes"]')
    .fill("Include an additional beam inspection in the agreed scope.");
  await dialog
    .getByRole("button", { name: "Create request", exact: true })
    .click();
  await dialog
    .getByRole("article")
    .filter({ hasText: proposalTitle })
    .getByRole("link", {
      name: "Review request and conversation →",
      exact: true,
    })
    .click();
  await page.waitForURL((url) =>
    /\/change-requests\/[^/]+$/.test(url.pathname),
  );
  await expect(
    page.getByRole("heading", {
      name: proposalTitle,
      exact: true,
    }),
  ).toBeVisible();
  const requestPath = new URL(page.url()).pathname;
  await expect(
    page.getByRole("link", { name: "All change requests", exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "View task files and outputs",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open full page", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Conversation", exact: true }).click();
  await page
    .getByLabel("New message", { exact: true })
    .fill("Please confirm the extra inspection before restarting work.");
  await page.getByRole("button", { name: "Post message", exact: true }).click();
  await expect(
    page.getByText(
      "Please confirm the extra inspection before restarting work.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByRole("combobox", { name: "Action", exact: true }).click();
  await page
    .getByRole("option", { name: "Assign reviewer", exact: true })
    .click();
  await page.getByRole("combobox", { name: "Reviewer", exact: true }).click();
  await page
    .getByRole("option", { name: "Joseph — assignee", exact: true })
    .click();
  await page
    .getByLabel("Reason", { exact: true })
    .fill("Please review this scope clarification.");
  await page
    .getByRole("button", { name: "Assign reviewer", exact: true })
    .click();
  await expect
    .poll(async () => (await api(requestPath)).status)
    .toBe("UNDER_REVIEW");
  assert.equal(
    liveConnections,
    connectionsAfterReload,
    "Client navigation must not reconnect the user stream or reset drafts",
  );
  steps.push(
    "Project change requests leads to task-linked proposal creation, a dedicated request page, conversation and reviewer assignment.",
  );

  const assignee = await browser.newPage({
    viewport: { width: 1365, height: 980 },
  });
  assignee.on("pageerror", (error) => errors.push(error.message));
  await login(assignee, fixture.accounts.joseph);
  await assignee.goto(`${origin}${requestPath}`);
  await assignee.waitForTimeout(1000);
  await assignee
    .getByLabel("Reason", { exact: true })
    .fill("The inspection scope is clear and feasible.");
  await assignee
    .getByRole("button", { name: "Record review", exact: true })
    .click();
  await expect(
    assignee.getByText("The inspection scope is clear and feasible.", {
      exact: true,
    }),
  ).toBeVisible();
  // Refresh request through client navigation to obtain the review's new revision.
  await page
    .getByRole("link", { name: "All change requests", exact: false })
    .click();
  await page.getByRole("link", { name: proposalTitle, exact: true }).click();
  await page
    .getByLabel("Reason", { exact: true })
    .fill("Approved; include the extra inspection when reopening work.");
  await page
    .getByRole("button", { name: "Record final decision", exact: true })
    .click();
  await expect
    .poll(async () => (await api(requestPath)).status)
    .toBe("APPROVED");
  await expect(
    page.getByText("APPROVED · Review round 1", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: `${out}/request-decision.png`,
    fullPage: true,
  });
  steps.push(
    "Assigned reviewer records a review; task reportee records the final decision without altering task completion or accepted files.",
  );

  await board(page);
  const historyBefore = await api(`${base}/checklist/${checklistId}/history`);
  const acceptedBefore = historyBefore.find(
    (row) => row.outcome === "ACCEPTED",
  );
  await menu(page, "In progress · Reopen checklist");
  await expect(
    page.getByRole("heading", { name: "Reopen accepted work", exact: true }),
  ).toBeVisible();
  const reopen = page.getByRole("button", {
    name: "Reopen for work",
    exact: true,
  });
  await expect(reopen).toBeDisabled();
  await page.getByLabel("Reason for reopening", { exact: true }).fill("   ");
  await expect(reopen).toBeDisabled();
  await page
    .getByLabel("Reason for reopening", { exact: true })
    .fill("Additional beam inspection approved in the change request.");
  await reopen.click();
  await stage("IN_PROGRESS");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const historyAfter = await api(`${base}/checklist/${checklistId}/history`);
  assert.deepEqual(
    historyAfter.find((row) => row.id === acceptedBefore.id),
    acceptedBefore,
  );
  const events = await api(`${base}/activity`);
  assert(
    events.some(
      (event) =>
        event.resourceId === checklistId &&
        event.reason ===
          "Additional beam inspection approved in the change request.",
    ),
  );
  steps.push(
    "Done-to-In-progress requires a nonblank reason, stores it in authorized activity and retains the accepted attempt and exact evidence unchanged.",
  );

  await board(assignee);
  await menu(assignee, "Move to To do");
  await stage("TODO");
  await expect(
    assignee.getByRole("region", { name: "Kanban columns" }),
  ).toHaveAttribute("aria-busy", "false");
  await menu(assignee, "Move to In progress");
  await stage("IN_PROGRESS");
  await expect(
    assignee.getByRole("region", { name: "Kanban columns" }),
  ).toHaveAttribute("aria-busy", "false");
  await menu(assignee, "In review · Submit for review");
  await assignee
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await stage("IN_REVIEW");
  await board(page);
  await menu(page, "Done · Accept and mark done");
  await page
    .getByRole("button", { name: "Accept and mark done", exact: true })
    .click();
  await stage("DONE");
  steps.push(
    "Assignee moves reopened work backward to To do, forward to In progress and submits from Kanban; reportee accepts it back into Done.",
  );
  await page.getByRole("link", { name: "Tasks", exact: true }).first().click();
  await page
    .getByRole("link", { name: "Design ceiling — accepted", exact: true })
    .click();
  await page.getByRole("button", { name: /Activity & comments/ }).click();
  await expect(
    page.getByText(
      "Reason for reopening: Additional beam inspection approved in the change request.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.screenshot({
    path: `${out}/reopening-history.png`,
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Close activity panel", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Browse task documents", exact: true })
    .click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("heading", {
      name: "Expected checklist outputs",
      exact: true,
    }),
  ).toBeVisible();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await expect(
    page.getByRole("button", { name: "Preview file", exact: true }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: `${out}/mobile-documents.png`,
    fullPage: true,
  });
  steps.push(
    "Task activity displays the stored reopening reason; task documents remain usable at 390px without page overflow.",
  );
  assert.deepEqual(errors, []);
  await writeFile(
    `${out}/results.json`,
    JSON.stringify({ steps, browserErrors: errors }, null, 2) + "\n",
  );
  console.log(JSON.stringify({ steps, browserErrors: errors }, null, 2));
} catch (error) {
  await page.screenshot({ path: `${out}/failure.png`, fullPage: true });
  await writeFile(
    `${out}/failure.txt`,
    page.url() + "\n" + (await page.locator("body").innerText()),
  );
  throw error;
} finally {
  await browser.close();
}
