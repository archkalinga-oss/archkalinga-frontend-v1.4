import type { ScopeDetail } from "../api/access-api";

export function accessTabs(detail?: ScopeDetail): string[] {
  if (!detail?.membership.active) return [];
  const role = detail.roles.find(({ id }) => id === detail.membership.roleId);
  const permissions = Array.isArray(role?.permissions) ? role.permissions : [];
  const can = (permission: string) =>
    permissions.includes("*") || permissions.includes(permission);
  return [
    ...(can("members.manage") ? ["Members"] : []),
    ...(can("roles.manage") ? ["Roles"] : []),
    ...(can("members.manage") ? ["Invitations"] : []),
    ...("discoveryEnabled" in detail && can("workspace.manage")
      ? ["General"]
      : []),
  ];
}
