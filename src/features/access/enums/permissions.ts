import type { Permission } from "../api/access-api";
export const permissionCatalog = [
  "workspace.manage",
  "projects.create",
  "projects.manage",
  "members.manage",
  "roles.manage",
  "tasks.read_all",
  "tasks.create",
  "configuration.manage",
  "scheduling.manage",
] satisfies Permission[];
