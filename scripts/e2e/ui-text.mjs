// Isolated browser rendering checks: mocked HTTP only; no existing app data used.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { webpack } = require("next/dist/compiled/webpack/webpack");
const { chromium, expect } = require("playwright/test");
const root = fileURLToPath(new URL("../../", import.meta.url));
const temp = await mkdtemp(path.join(tmpdir(), "archkalinga-ui-text-"));
let browser, page;
const errors = [],
  unexpected = [];
try {
  const loader = path.join(temp, "loader.cjs");
  await writeFile(
    loader,
    `const ts = require(${JSON.stringify(require.resolve("typescript"))}); module.exports = function(source) { return ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText; };`,
  );
  await new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: "development",
      devtool: false,
      context: root,
      entry: path.join(root, "scripts/e2e/ui-text-harness.tsx"),
      output: { path: temp, filename: "bundle.js" },
      resolve: {
        extensions: [".ts", ".tsx", ".js"],
        alias: { "@": path.join(root, "src") },
      },
      module: {
        rules: [{ test: /\.tsx?$/, exclude: /node_modules/, use: loader }],
      },
      plugins: [
        new webpack.DefinePlugin({
          "process.env": JSON.stringify({
            NODE_ENV: "development",
            NEXT_PUBLIC_API_BASE_URL: "http://localhost:17778/api",
          }),
        }),
      ],
    });
    compiler.run((error, stats) =>
      compiler.close(() =>
        error
          ? reject(error)
          : stats.hasErrors()
            ? reject(new Error(stats.toString({ all: false, errors: true })))
            : resolve(),
      ),
    );
  });
  const bundle = await readFile(path.join(temp, "bundle.js"));
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  const date = "2026-12-04T09:40:00.000Z";
  await page.route("http://localhost:17778/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/bundle.js")
      return route.fulfill({
        contentType: "text/javascript; charset=utf-8",
        body: bundle,
      });
    if (url.pathname === "/")
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: '<meta charset="utf-8"><div id="root"></div><script src="/bundle.js"></script>',
      });
    let data;
    if (url.pathname.endsWith("/change-requests/request/messages"))
      data = [
        "ESCALATE",
        "PROPOSE_RESOLUTION",
        "PASS_DOWN",
        "ACCEPT",
        "REOPEN",
      ].map((action, index) => ({
        id: String(index),
        projectId: "project",
        changeRequestId: "request",
        body: `${action}: Caf&eacute;&amp;#x20;plan`,
        authorUserId: "author",
        deletedAt: null,
        revision: 1,
        createdAt: date,
        updatedAt: date,
        attachments: [],
      }));
    else if (url.pathname.endsWith("/tasks/task/comments"))
      data = [
        {
          id: "comment",
          body: "PROPOSE_RESOLUTION: Review&amp;#x20;today",
          authorUserId: "author",
          createdAt: date,
          updatedAt: date,
          deletedAt: null,
          revision: 1,
          parentCommentId: null,
        },
      ];
    else if (url.pathname.endsWith("/members"))
      data = [
        {
          membership: { userId: "author" },
          displayName: "Caf&eacute; reviewer",
        },
      ];
    else if (url.pathname.endsWith("/activity"))
      data = [
        {
          id: "event",
          eventType: "CHANGE_REQUEST_PROPOSE_RESOLUTION",
          taskId: null,
          createdAt: date,
        },
      ];
    else {
      unexpected.push(url.pathname);
      return route.fulfill({
        status: 404,
        json: { error: { code: "NOT_FOUND" } },
      });
    }
    return route.fulfill({ json: data });
  });
  await page.goto("http://localhost:17778/");
  await expect(
    page.getByRole("heading", { name: "TASK_DRAFT & Café", exact: true }),
  )
    .toBeVisible()
    .catch(async (error) => {
      console.error({ errors, text: await page.locator("body").innerText() });
      throw error;
    });
  const conversation = page.getByRole("region", {
    name: "Conversation display",
  });
  for (const action of [
    "Escalate",
    "Propose resolution",
    "Pass down",
    "Accept",
    "Reopen",
  ])
    await expect(
      conversation.getByText(`${action}: Café plan`, { exact: true }),
    ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Discussion display" })
      .getByText("Propose resolution: Review today", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Activity display" })
      .getByText("Change request propose resolution", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Schedule display" })
      .getByText("Propose resolution: Plan changed", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Schedule display" })
      .getByText("Open", { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("combobox", { name: "Workflow status" })
      .locator('[data-slot="select-value"]'),
  ).toHaveText("In progress");
  await page.getByRole("combobox", { name: "Workflow status" }).click();
  await page
    .getByRole("option", { name: "Propose resolution", exact: true })
    .click();
  assert.equal(
    await page.locator('input[name="status"]').inputValue(),
    "PROPOSE_RESOLUTION",
  );
  await expect(
    page.getByRole("textbox", { name: "Untouched draft" }),
  ).toHaveValue("PROPOSE_RESOLUTION: literal &amp; text");
  const visibleText = await page.locator("body").innerText();
  assert.doesNotMatch(
    visibleText,
    /\b(?:PROPOSE_RESOLUTION|PASS_DOWN|ESCALATE|REOPEN|ACCEPT)\b/,
  );
  assert.doesNotMatch(visibleText, /&(?:#x?[0-9a-f]+|amp|eacute|nbsp);/i);
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "Browser UI text checks passed: conversation, discussion, activity, schedule fields, headings, dropdown labels, unchanged API values and drafts.",
  );
} catch (error) {
  console.error({
    errors,
    unexpected,
    text: await page?.locator("body").innerText(),
  });
  throw error;
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
