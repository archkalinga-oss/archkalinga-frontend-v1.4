import { peopleSearchQuery } from "@/shared/lib/people-search";
import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
export const discoverPeople = createAppThunk(
  "users/discoverPeople",
  async (
    {
      workspaceId,
      search,
      offset = 0,
    }: { workspaceId: string; search: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/identity/discovery/{workspaceId}", {
        params: {
          path: { workspaceId },
          query: { q: peopleSearchQuery(search), offset, limit: 50 },
        },
        signal,
      }),
    ),
);
export const loadAdminUsers = createAppThunk(
  "users/loadAdminUsers",
  async (
    { search = "", offset = 0 }: { search?: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/identity/admin/users", {
        params: { query: { search, offset, limit: 50 } },
        signal,
      }),
    ),
);
export const loadUserOffboarding = createAppThunk(
  "users/loadUserOffboarding",
  async (
    { userId, offset = 0 }: { userId: string; offset?: number },
    { extra, signal },
  ) =>
    apiData(
      await extra.client.GET("/identity/admin/users/{userId}/offboarding", {
        params: { path: { userId }, query: { offset } },
        signal,
      }),
    ),
);
export const setUserDisabled = createAppThunk(
  "users/setUserDisabled",
  async (
    { userId, disabled }: { userId: string; disabled: boolean },
    { extra },
  ) =>
    apiData(
      await extra.client.PATCH("/identity/admin/users/{userId}", {
        params: { path: { userId } },
        body: { disabled },
      }),
    ),
);
