// Read-only responsive UI check against the disposable fixture; no task is submitted.
import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { chromium, expect } from "playwright/test";
const phase = process.env.READABILITY_UI_PHASE ?? "after";
const output = `/tmp/junior-readability-ui/${phase}`;
await mkdir(output, { recursive: true });
const fixture = JSON.parse(
  await readFile("/tmp/archkalinga-screenshot-fixture.json", "utf8"),
);
const browser = await chromium.launch({ headless: true });
const errors = [],
  measurements = {};
try {
  for (const [name, viewport] of Object.entries({
    desktop: { width: 1365, height: 980 },
    mobile: { width: 390, height: 844 },
  })) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://localhost:17000/login");
    await page.getByLabel("Email address").fill(fixture.accounts.john.email);
    await page
      .getByLabel("Password", { exact: true })
      .fill(fixture.accounts.john.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL((url) => !url.pathname.includes("login"));
    await page.goto(
      `http://localhost:17000/projects/${fixture.projectId}/tasks?view=board`,
    );
    const board = page.getByRole("region", { name: "Kanban columns" });
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute("aria-busy", "false");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      true,
      `${name}: page has horizontal overflow`,
    );
    await page.screenshot({
      path: `${output}/${name}-board.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Add task", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page
      .getByLabel("Task title", { exact: true })
      .fill("Readability preview");
    await expect(
      page.locator('[contenteditable="true"][aria-label="Description"]'),
    ).toBeVisible();
    const inputBounds = await page
      .getByLabel("Task title", { exact: true })
      .boundingBox();
    const dialogBounds = await dialog.boundingBox();
    const continueBounds = await page
      .getByRole("button", { name: "Continue", exact: true })
      .boundingBox();
    assert(
      dialogBounds.x >= 0 &&
        dialogBounds.x + dialogBounds.width <= viewport.width,
      `${name}: dialog overflows horizontally`,
    );
    measurements[name] = {
      dialog: dialogBounds,
      input: inputBounds,
      continue: continueBounds,
    };
    await page.screenshot({
      path: `${output}/${name}-form.png`,
      fullPage: true,
    });
    await page.screenshot({
      path: `${output}/${name}-form-loaded.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Review task", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Create task", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `${output}/${name}-review.png`,
      fullPage: true,
    });
    if (phase === "after") {
      await page
        .getByRole("button", { name: "Create task", exact: true })
        .click();
      await page.waitForURL((url) => /\/tasks\/[^/]+$/.test(url.pathname));
      await expect(
        page.getByRole("heading", { name: "Readability preview", exact: true }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Edit task", exact: true })
        .click();
      await expect(page.getByLabel("Task title", { exact: true })).toHaveValue(
        "Readability preview",
      );
      await page
        .getByLabel("Task title", { exact: true })
        .fill("Readability preview edited");
      await page
        .getByRole("button", { name: "Review task", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click();
      await expect(
        page.getByRole("heading", {
          name: "Readability preview edited",
          exact: true,
        }),
      ).toBeVisible();
      await page
        .getByRole("tab", { name: "Files & resources", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Add input document", exact: true })
        .click();
      await page.getByLabel("Name", { exact: true }).fill("Readability input");
      await page
        .getByRole("button", { name: "Save input", exact: true })
        .click();
      const documentCard = page.getByRole("article").filter({
        has: page.getByRole("heading", {
          name: "Readability input",
          exact: true,
        }),
      });
      await expect(documentCard).toBeVisible();
      await documentCard.locator('input[type="file"]').setInputFiles({
        name: "readability.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Readability preview\n<not-html>"),
      });
      await expect(
        documentCard.getByText("readability.txt", { exact: true }),
      ).toBeVisible();
      await documentCard
        .getByRole("button", { name: "Preview file", exact: true })
        .click();
      await expect(page.getByRole("dialog").locator("pre")).toHaveText(
        "Readability preview\n<not-html>",
      );
      await page.screenshot({
        path: `${output}/${name}-file-preview.png`,
        fullPage: true,
      });
    }
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(
    `${output}/measurements.json`,
    JSON.stringify(measurements, null, 2),
  );
  if (phase === "after") {
    const before = JSON.parse(
      await readFile(
        "/tmp/junior-readability-ui/before/measurements.json",
        "utf8",
      ),
    );
    for (const name of Object.keys(measurements))
      for (const element of Object.keys(measurements[name]))
        for (const axis of ["x", "y", "width", "height"]) {
          assert(
            Math.abs(
              before[name][element][axis] - measurements[name][element][axis],
            ) <= 1,
            `${name} ${element}.${axis} changed`,
          );
        }
  }
  console.log(
    `Passed ${phase} responsive UI checks: desktop/mobile board, task form, review, accessible controls, no page overflow, no browser errors${phase === "after" ? ", unchanged dialog/control geometry, real task create/edit and document upload/preview" : ""}. Screenshots: ${output}`,
  );
} finally {
  await browser.close();
}
