import type { Transport } from "@/shared/api/client";
import { apiData } from "@/shared/api/client";
import type { paths } from "@/shared/api/schema";
export type AccessClient = Transport["client"];
export type AccessScope = { kind: "workspace" | "project"; id: string };
type RoleInput =
  paths["/projects/{id}/roles"]["post"]["requestBody"]["content"]["application/json"];
type MemberInput =
  paths["/projects/{id}/members/{userId}"]["patch"]["requestBody"]["content"]["application/json"];
type OwnershipInput =
  paths["/projects/{id}/ownership"]["post"]["requestBody"]["content"]["application/json"];
export type Permission = RoleInput["permissions"][number];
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
export function accessApi(client: AccessClient, scope: AccessScope) {
  const workspaceId = scope.id,
    projectId = scope.id;
  const workspace = scope.kind === "workspace";
  return {
    detail: async (signal?: AbortSignal) =>
      workspace
        ? apiData(
            await client.GET("/workspaces/{id}", {
              params: { path: { id: workspaceId } },
              signal,
            }),
          )
        : apiData(
            await client.GET("/projects/{id}", {
              params: { path: { id: projectId } },
              signal,
            }),
          ),
    members: async (offset: number, signal?: AbortSignal) =>
      workspace
        ? apiData(
            await client.GET("/workspaces/{id}/members", {
              params: { path: { id: workspaceId }, query: { offset } },
              signal,
            }),
          )
        : apiData(
            await client.GET("/projects/{id}/members", {
              params: { path: { id: projectId }, query: { offset } },
              signal,
            }),
          ),
    member: async (userId: string, body: MemberInput) =>
      workspace
        ? apiData(
            await client.PATCH("/workspaces/{id}/members/{userId}", {
              params: { path: { id: workspaceId, userId } },
              body,
            }),
          )
        : apiData(
            await client.PATCH("/projects/{id}/members/{userId}", {
              params: { path: { id: projectId, userId } },
              body,
            }),
          ),
    createRole: async (body: RoleInput) =>
      workspace
        ? apiData(
            await client.POST("/workspaces/{id}/roles", {
              params: { path: { id: workspaceId } },
              body,
            }),
          )
        : apiData(
            await client.POST("/projects/{id}/roles", {
              params: { path: { id: projectId } },
              body,
            }),
          ),
    updateRole: async (
      roleId: string,
      body: RoleInput & { expectedRevision: number },
    ) =>
      workspace
        ? apiData(
            await client.PATCH("/workspaces/{id}/roles/{roleId}", {
              params: { path: { id: workspaceId, roleId } },
              body,
            }),
          )
        : apiData(
            await client.PATCH("/projects/{id}/roles/{roleId}", {
              params: { path: { id: projectId, roleId } },
              body,
            }),
          ),
    deleteRole: async (roleId: string, expectedRevision: number) =>
      workspace
        ? apiData(
            await client.DELETE("/workspaces/{id}/roles/{roleId}", {
              params: { path: { id: workspaceId, roleId } },
              body: { expectedRevision },
            }),
          )
        : apiData(
            await client.DELETE("/projects/{id}/roles/{roleId}", {
              params: { path: { id: projectId, roleId } },
              body: { expectedRevision },
            }),
          ),
    invite: async (body: { email: string; roleId: string }) =>
      workspace
        ? apiData(
            await client.POST("/workspaces/{id}/invitations", {
              params: { path: { id: workspaceId } },
              body,
            }),
          )
        : apiData(
            await client.POST("/projects/{id}/invitations", {
              params: { path: { id: projectId } },
              body,
            }),
          ),
    revoke: async (inviteId: string) =>
      workspace
        ? apiData(
            await client.POST(
              "/workspaces/{id}/invitations/{inviteId}/revoke",
              {
                params: { path: { id: workspaceId, inviteId } },
              },
            ),
          )
        : apiData(
            await client.POST("/projects/{id}/invitations/{inviteId}/revoke", {
              params: { path: { id: projectId, inviteId } },
            }),
          ),
    ownership: async (body: OwnershipInput) =>
      workspace
        ? apiData(
            await client.POST("/workspaces/{id}/ownership", {
              params: { path: { id: workspaceId } },
              body,
            }),
          )
        : apiData(
            await client.POST("/projects/{id}/ownership", {
              params: { path: { id: projectId } },
              body,
            }),
          ),
  };
}
export type AccessApi = ReturnType<typeof accessApi>;
export type ScopeDetail = Awaited<ReturnType<AccessApi["detail"]>>;
export type ScopeMember = Awaited<ReturnType<AccessApi["members"]>>[number];
