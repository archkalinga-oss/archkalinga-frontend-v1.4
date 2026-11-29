// Browser lifecycle checks with mocked HTTP responses. No backend or existing application data is used.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { webpack } = require("next/dist/compiled/webpack/webpack");
const { chromium } = require("playwright");
const { expect } = require("playwright/test");
const root = fileURLToPath(new URL("../../", import.meta.url));
const temp = await mkdtemp(path.join(tmpdir(), "archkalinga-form-sessions-"));
let browser, page;
try {
  const loader = path.join(temp, "typescript-loader.cjs");
  await writeFile(
    loader,
    `const ts = require(${JSON.stringify(require.resolve("typescript"))}); module.exports = function(source) { return ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText; };`,
  );
  await new Promise((resolve, reject) => {
    const compiler = webpack({
      mode: "development",
      devtool: false,
      context: root,
      entry: path.join(root, "scripts/e2e/form-session-harness.tsx"),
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
          "process.env.NEXT_PUBLIC_API_BASE_URL":
            JSON.stringify("http://forms.test"),
        }),
      ],
    });
    compiler.run((error, stats) =>
      compiler.close(() => {
        if (error) reject(error);
        else if (stats.hasErrors())
          reject(new Error(stats.toString({ all: false, errors: true })));
        else resolve();
      }),
    );
  });
  const bundle = await readFile(path.join(temp, "bundle.js"));
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage();
  await page.route("http://localhost:17777/**", (route) =>
    route.request().url().endsWith("/bundle.js")
      ? route.fulfill({ contentType: "text/javascript", body: bundle })
      : route.fulfill({
          contentType: "text/html",
          body: '<div id="root"></div><script src="/bundle.js"></script>',
        }),
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const requests = [];
  let writeMode = "success",
    revision = 1,
    heldWrite,
    searchFailed = false;
  function snapshot(id) {
    return {
      taskId: id,
      expectedRevision: revision,
      task: {
        title: `${id} revision ${revision}`,
        parentTaskId: null,
        description: "",
        rank: 0,
        assigneeUserIds: [],
        reporteeMembershipId: null,
        labelIds: [],
      },
      checklists: [],
      starterDocuments: [],
      dependencies: [],
      taskDependencies: [],
    };
  }
  await page.route("http://forms.test/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({
      method: request.method(),
      path: url.pathname,
      body: request.postDataJSON(),
    });
    const reply = (data, status = 200) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    if (
      request.method() === "GET" &&
      url.pathname.includes("/task-submissions/")
    )
      return reply(snapshot(url.pathname.split("/").at(-1)));
    if (request.method() === "GET" && /\/tasks\/[^/]+$/.test(url.pathname)) {
      const id = url.pathname.split("/").at(-1);
      return reply({ id, title: id, checklist: [], children: [] });
    }
    if (request.method() === "PATCH") {
      if (writeMode === "uncertain")
        return reply({ code: "SERVER_ERROR" }, 500);
      if (writeMode === "conflict")
        return reply({ code: "STALE_REVISION" }, 409);
      if (writeMode === "hold")
        await new Promise((resolve) => {
          heldWrite = resolve;
        });
      const id = url.pathname.split("/").at(-1);
      return reply({
        receipt: { taskId: id },
        current: { id, title: id, checklist: [], children: [] },
      });
    }
    if (url.pathname.includes("/attachments/"))
      return route.fulfill({
        contentType: "application/pdf",
        body: "%PDF-test",
      });
    if (url.pathname.includes("/workspaces/")) {
      const query = url.searchParams.get("search");
      if (query === "recover" && !searchFailed) {
        searchFailed = true;
        return reply({ code: "SEARCH_FAILED" }, 400);
      }
      return reply([{ project: { id: "result", name: query } }]);
    }
    return reply([]);
  });
  await page.goto("http://localhost:17777/");
  await page.waitForFunction(() => !!window.formSessions);
  const mount = (view) =>
    page.evaluate((view) => window.formSessions.mount(view), view);
  const title = page.getByLabel("Task title");
  await mount({ kind: "task", id: "a" });
  await expect(title).toHaveValue("a revision 1");
  await title.fill("Unsaved A");
  revision = 2;
  await page.evaluate(() => window.formSessions.refresh());
  await mount({ kind: "task", id: "a" });
  await expect(title).toHaveValue("Unsaved A");
  assert.equal(
    requests.filter(
      (request) =>
        request.method === "GET" &&
        request.path.endsWith("/task-submissions/a"),
    ).length,
    1,
  );
  await mount({ kind: "task", id: "b" });
  await expect(title).toHaveValue("b revision 2");
  await title.fill("Changed B");
  writeMode = "uncertain";
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("status")).toHaveText("uncertain");
  const uncertain = requests
    .filter((request) => request.method === "PATCH")
    .at(-1).body;
  writeMode = "success";
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page.waitForFunction(() =>
    window.formSessions.completions.includes("b"),
  );
  assert.deepEqual(
    requests.filter((request) => request.method === "PATCH").at(-1).body,
    uncertain,
  );

  await mount({ kind: "task", id: "c" });
  await expect(title).toHaveValue("c revision 2");
  await title.fill("Conflict draft");
  writeMode = "conflict";
  revision = 3;
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("conflict")).toHaveText("true");
  await expect(title).toHaveValue("Conflict draft");
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="status"]')?.textContent ===
      "failed",
  );
  // Wait for the latest snapshot read before explicitly discarding the retained draft.
  await expect
    .poll(
      () =>
        requests.filter(
          (request) =>
            request.method === "GET" &&
            request.path.endsWith("/task-submissions/c"),
        ).length,
    )
    .toBe(2);
  await page.getByRole("button", { name: "Load latest" }).click();
  await expect(title).toHaveValue("c revision 3");
  await expect(page.getByTestId("status")).toHaveText("idle");

  await mount({ kind: "task", id: "late" });
  await expect(title).toHaveValue("late revision 3");
  await title.fill("Pending old form");
  writeMode = "hold";
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect.poll(() => !!heldWrite).toBe(true);
  await mount({ kind: "task", id: "new" });
  await expect(title).toHaveValue("new revision 3");
  heldWrite();
  writeMode = "success";
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeEnabled();
  assert.equal(
    await page.evaluate(() => window.formSessions.completions.includes("late")),
    false,
  );
  await expect(title).toHaveValue("new revision 3");

  await mount({ kind: "request", id: "a" });
  await page.getByRole("button", { name: "Toggle form" }).click();
  await page.getByLabel("Request title").fill("Retained proposal");
  await page.getByRole("button", { name: "Toggle form" }).click();
  await page.getByRole("button", { name: "Toggle form" }).click();
  await expect(page.getByLabel("Request title")).toHaveValue(
    "Retained proposal",
  );
  await mount({ kind: "request", id: "b" });
  await page.getByRole("button", { name: "Toggle form" }).click();
  await expect(page.getByLabel("Request title")).toHaveValue("");

  await mount({ kind: "preview", id: "file", version: 1 });
  await page.getByRole("button", { name: "Open preview" }).click();
  await expect(page.getByTestId("preview")).toHaveText(/^blob:/);
  const previews = () =>
    requests.filter((request) => request.path.includes("/attachments/")).length;
  assert.equal(previews(), 1);
  await mount({ kind: "preview", id: "file", version: 1 });
  await expect(page.getByTestId("preview")).toHaveText(/^blob:/);
  assert.equal(previews(), 1);
  await mount({ kind: "preview", id: "file", version: 2 });
  await expect.poll(previews).toBe(2);
  await page.getByRole("button", { name: "Close preview" }).click();
  await expect
    .poll(() => page.evaluate(() => window.formSessions.revokedUrls.length))
    .toBe(2);

  await mount({ kind: "search", query: "" });
  await expect(page.getByTestId("search")).toHaveText("idle");
  await mount({ kind: "search", query: "alpha" });
  await expect(page.getByTestId("search")).toHaveText("alpha");
  await mount({ kind: "search", query: "beta" });
  await expect(page.getByTestId("search")).toHaveText("beta");
  await mount({ kind: "search", query: "recover" });
  await expect(page.getByTestId("search")).toHaveText("error");
  await page.getByRole("button", { name: "Retry search" }).click();
  await expect(page.getByTestId("search")).toHaveText("recover");
  assert.deepEqual(errors, []);
  console.log(
    "Passed browser lifecycle checks: task identity/draft retention, uncertain retry identity, conflict recovery, late writes, request drafts, preview refresh/cleanup, and search states.",
  );
} catch (error) {
  if (page) console.error(await page.locator("body").innerText());
  throw error;
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
