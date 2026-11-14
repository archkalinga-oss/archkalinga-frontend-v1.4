import { accessTabs } from "../utils/access-permissions";
import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
import { createAppThunk } from "@/store/createAppThunk";
import {
  accessApi,
  type AccessScope,
  type Permission,
  type ScopeMember,
} from "../api/access-api";
export const loadAccess = createAppThunk(
  "access/loadAccess",
  async (scope: AccessScope, { extra, signal }) => {
    const api = accessApi(extra.client, scope);
    const detail = await api.getScopeDetails(signal);
    const members: ScopeMember[] = [];
    if (!accessTabs(detail).includes("Members")) return { detail, members };
    let offset = 0;
    for (;;) {
      const page = await api.listMembers(offset, signal);
      members.push(...page);
      if (page.length < 100) break;
      offset += page.length;
      if (offset > 100000)
        throw new Error("Membership pagination limit reached");
    }
    return { detail, members };
  },
);
export const createRole = createAppThunk(
  "access/createRole",
  async (
    {
      scope,
      name,
      permissions,
    }: { scope: AccessScope; name: string; permissions: Permission[] },
    { extra },
  ) => accessApi(extra.client, scope).createRole({ name, permissions }),
);
export const updateRole = createAppThunk(
  "access/updateRole",
  async (
    {
      scope,
      roleId,
      name,
      permissions,
      expectedRevision,
    }: {
      scope: AccessScope;
      roleId: string;
      name: string;
      permissions: Permission[];
      expectedRevision: number;
    },
    { extra },
  ) =>
    accessApi(extra.client, scope).updateRole(roleId, {
      name,
      permissions,
      expectedRevision,
    }),
);
export const deleteRole = createAppThunk(
  "access/deleteRole",
  async (
    {
      scope,
      roleId,
      expectedRevision,
    }: { scope: AccessScope; roleId: string; expectedRevision: number },
    { extra },
  ) => accessApi(extra.client, scope).deleteRole(roleId, expectedRevision),
);
export const updateMembership = createAppThunk(
  "access/updateMembership",
  async (
    {
      scope,
      userId,
      body,
    }: {
      scope: AccessScope;
      userId: string;
      body: operations["ProjectsController_member"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) => accessApi(extra.client, scope).updateMember(userId, body),
);
export const inviteMember = createAppThunk(
  "access/inviteMember",
  async (
    {
      scope,
      email,
      roleId,
    }: { scope: AccessScope; email: string; roleId: string },
    { extra },
  ) => accessApi(extra.client, scope).inviteMember({ email, roleId }),
);
export const revokeInvitation = createAppThunk(
  "access/revokeInvitation",
  async (
    { scope, inviteId }: { scope: AccessScope; inviteId: string },
    { extra },
  ) => accessApi(extra.client, scope).revokeInvitation(inviteId),
);
export const decideInvitation = createAppThunk(
  "access/decideInvitation",
  async (
    {
      kind,
      token,
      accept,
    }: { kind: AccessScope["kind"]; token: string; accept: boolean },
    { extra },
  ) =>
    kind === "workspace"
      ? apiData(
          await extra.client.POST("/workspaces/invitations/decide", {
            body: { token, accept },
          }),
        )
      : apiData(
          await extra.client.POST("/projects/invitations/decide", {
            body: { token, accept },
          }),
        ),
);
export const transferOwnership = createAppThunk(
  "access/transferOwnership",
  async (
    {
      scope,
      body,
    }: {
      scope: AccessScope;
      body: operations["ProjectsMembersController_transferOwnership"]["requestBody"]["content"]["application/json"];
    },
    { extra },
  ) => accessApi(extra.client, scope).transferOwnership(body),
);
