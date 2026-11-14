// Mocked browser regression: no backend data is read or changed.
import assert from "node:assert/strict";
import { chromium, expect } from "playwright/test";
const origin = process.env.ACCESS_TEST_ORIGIN ?? "http://localhost:17000";
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  for (const viewport of [
    { width: 1365, height: 980 },
    { width: 390, height: 844 },
  ]) {
    for (const permissions of [
      [],
      ["denied"],
      ["workspace.manage"],
      ["members.manage"],
      ["*"],
    ]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      const requests = [];
      const workspace = {
        id: "workspace",
        name: "Permission test",
        revision: 1,
        createdByUserId: "owner",
        discoveryEnabled: false,
        archivedAt: null,
      };
      await context.route("http://localhost:7014/**", async (route) => {
        const path = new URL(route.request().url()).pathname;
        requests.push(path);
        if (
          path === "/workspaces/workspace" &&
          permissions.includes("denied")
        ) {
          await route.fulfill({
            status: 403,
            contentType: "application/json",
            body: JSON.stringify({ error: { code: "FORBIDDEN" } }),
          });
          return;
        }
        if (path === "/notifications/events") {
          await route.fulfill({
            status: 200,
            contentType: "text/event-stream",
            body: ": connected\n\n",
          });
          return;
        }
        const responses = {
          "/identity/sessions/bootstrap": { csrfToken: "csrf" },
          "/identity/sessions/refresh": {
            accessToken: "token",
            csrfToken: "csrf",
            expiresIn: 3600,
          },
          "/identity/me": {
            id: "user",
            displayName: "Test member",
            email: "test@example.test",
          },
          "/workspaces": [{ workspace }],
          "/workspaces/workspace": {
            ...workspace,
            membership: {
              active: true,
              roleId: "role",
              userId: "user",
              revision: 1,
            },
            roles: [
              { id: "role", name: "Test role", permissions, revision: 1 },
            ],
          },
          "/workspaces/workspace/projects": [],
          "/workspaces/workspace/members": [],
          "/notifications": { items: [], nextCursor: null },
          "/notifications/summary": { unreadCount: 0 },
        };
        assert.ok(path in responses, `Unexpected API request: ${path}`);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
          },
          body: JSON.stringify(responses[path]),
        });
      });
      await page.goto(`${origin}/settings/access`);
      if (!permissions.length || permissions.includes("denied")) {
        await page.waitForURL(`${origin}/`);
        await expect(
          page.getByRole("heading", { name: "Workspace access", exact: true }),
        ).toHaveCount(0);
        await expect(page.locator('a[href="/settings/access"]')).toHaveCount(0);
        assert.equal(requests.includes("/workspaces/workspace/members"), false);
      } else {
        await expect(
          page.getByRole("heading", { name: "Workspace access", exact: true }),
        ).toBeVisible();
        await expect(page.locator('a[href="/settings/access"]')).toHaveCount(1);
        const tabs = page
          .getByRole("navigation", { name: "Sections", exact: true })
          .getByRole("button");
        assert.deepEqual(
          await tabs.allTextContents(),
          permissions.includes("*")
            ? ["Members", "Roles", "Invitations", "General"]
            : permissions.includes("members.manage")
              ? ["Members", "Invitations"]
              : ["General"],
        );
        assert.equal(
          requests.includes("/workspaces/workspace/members"),
          permissions.includes("*") || permissions.includes("members.manage"),
        );
      }
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await context.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed settings visibility: denied direct URLs/sidebar, section permissions, wildcard owners and responsive layouts; zero browser errors.",
  );
} finally {
  await browser.close();
}
