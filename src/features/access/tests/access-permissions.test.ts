import assert from "node:assert/strict";
import test from "node:test";
import type { ScopeDetail } from "../api/access-api";
import { accessTabs } from "../utils/access-permissions";
import { loadAccess } from "../thunks/access-thunks";
import { configureStore } from "@reduxjs/toolkit";
import { createTransport } from "@/shared/api/client";
import reducer from "../slices/access-slice";

function detail(permissions: unknown, workspace = true) {
  return {
    id: "workspace",
    ...(workspace ? { discoveryEnabled: false } : {}),
    membership: { active: true, roleId: "role" },
    roles: [{ id: "role", permissions }],
  } as ScopeDetail;
}
test("settings stay hidden until an active membership grants access", () => {
  assert.deepEqual(accessTabs(), []);
  assert.deepEqual(accessTabs(detail(["projects.create"])), []);
  assert.deepEqual(accessTabs(detail(null)), []);
  const inactive = detail(["*"]);
  inactive.membership.active = false;
  assert.deepEqual(accessTabs(inactive), []);
  const missingRole = detail(["*"]);
  missingRole.membership.roleId = "missing";
  assert.deepEqual(accessTabs(missingRole), []);
});
test("each settings section uses its own permission, including wildcard owners", () => {
  assert.deepEqual(accessTabs(detail(["workspace.manage"])), ["General"]);
  assert.deepEqual(accessTabs(detail(["members.manage"])), [
    "Members",
    "Invitations",
  ]);
  assert.deepEqual(accessTabs(detail(["roles.manage"])), ["Roles"]);
  assert.deepEqual(accessTabs(detail(["*"])), [
    "Members",
    "Roles",
    "Invitations",
    "General",
  ]);
  assert.deepEqual(accessTabs(detail(["*"], false)), [
    "Members",
    "Roles",
    "Invitations",
  ]);
});
test("loading settings never requests the protected member list without permission", async (t) => {
  for (const permissions of [
    [],
    ["workspace.manage"],
    ["roles.manage"],
    ["members.manage"],
  ]) {
    const paths: string[] = [];
    t.mock.method(globalThis, "fetch", async (request: Request) => {
      const path = new URL(request.url).pathname;
      paths.push(path);
      return Response.json(
        path.endsWith("/members") ? [] : detail(permissions),
      );
    });
    const store = configureStore({
      reducer,
      middleware: (getDefault) =>
        getDefault({
          thunk: {
            extraArgument: createTransport("https://api.test"),
          },
        }),
    });
    await store
      .dispatch(loadAccess({ kind: "workspace", id: "workspace" }))
      .unwrap();
    assert.deepEqual(
      paths,
      permissions.includes("members.manage")
        ? ["/workspaces/workspace", "/workspaces/workspace/members"]
        : ["/workspaces/workspace"],
    );
  }
});

test("a late workspace detail cannot restore navigation from a previous workspace", async () => {
  const { default: projects } =
    await import("@/features/projects/slices/project-slice");
  const { loadWorkspaceDetail } =
    await import("@/features/projects/thunks/project-thunks");
  const { changeWorkspace, clearAuthorizedViews } =
    await import("@/store/events");
  let state = projects(undefined, changeWorkspace("workspace"));
  state = projects(state, loadWorkspaceDetail.pending("first", "workspace"));
  state = projects(state, changeWorkspace("second"));
  state = projects(
    state,
    loadWorkspaceDetail.fulfilled(
      detail([
        "*",
      ]) as import("@/shared/api/schema").components["schemas"]["WorkspacesController_detail"],
      "first",
      "workspace",
    ),
  );
  assert.equal(state.workspaceDetail, undefined);
  state = projects(state, loadWorkspaceDetail.pending("second", "second"));
  state = projects(state, clearAuthorizedViews());
  state = projects(
    state,
    loadWorkspaceDetail.fulfilled(
      {
        ...detail(["*"]),
        id: "second",
      } as import("@/shared/api/schema").components["schemas"]["WorkspacesController_detail"],
      "second",
      "second",
    ),
  );
  assert.equal(state.workspaceDetail, undefined);
});
