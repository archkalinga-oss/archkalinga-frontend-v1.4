import type { Middleware } from "@reduxjs/toolkit";
import {
  clearAuthorizedViews,
  clearUserData,
  changeWorkspace,
  changeProject,
} from "./events";
// Request generations follow data ownership: a project switch must not cancel
// workspace discovery, but signing out invalidates every user-scoped result.
export const scopeGuard: Middleware = () => {
  const generations = { identity: 0, workspace: 0, project: 0 };
  const requests = new Map<string, number>();
  return (next) => (action) => {
    if (
      typeof action !== "object" ||
      action === null ||
      !("type" in action) ||
      typeof action.type !== "string"
    )
      return next(action);
    if (clearUserData.match(action)) {
      generations.identity++;
      generations.workspace++;
      generations.project++;
    }
    if (changeWorkspace.match(action)) {
      generations.workspace++;
      generations.project++;
    }
    if (changeProject.match(action) || clearAuthorizedViews.match(action))
      generations.project++;
    if (
      /^identity\/(restoreSession|signIn|validateOtp|signOut|signOutAll|changePassword)\//.test(
        action.type,
      )
    )
      return next(action);
    const owner =
      action.type.startsWith("projects/loadWorkspaces/") ||
      action.type.startsWith("identity/") ||
      action.type.startsWith("health/") ||
      action.type.startsWith("users/") ||
      action.type.startsWith("collaboration/loadNotifications/") ||
      action.type.startsWith("collaboration/updateNotification/") ||
      action.type.startsWith("account/")
        ? "identity"
        : action.type.startsWith("projects/loadWorkspaceProjects/")
          ? "workspace"
          : "project";
    if (
      "meta" in action &&
      typeof action.meta === "object" &&
      action.meta !== null &&
      "requestId" in action.meta &&
      typeof action.meta.requestId === "string"
    ) {
      const id = action.meta.requestId;
      if (action.type.endsWith("/pending"))
        requests.set(id, generations[owner]);
      else if (
        action.type.endsWith("/fulfilled") ||
        action.type.endsWith("/rejected")
      ) {
        const started = requests.get(id);
        requests.delete(id);
        if (started !== generations[owner]) return action;
      }
    }
    return next(action);
  };
};
