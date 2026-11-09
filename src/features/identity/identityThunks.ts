import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiData, ApiError, type Transport } from "@/shared/api/client";
import { clearUserData } from "@/store/events";
import type { components, operations } from "@/shared/api/schema";
type Profile = components["schemas"]["ProfileController_me"];
type Login =
  operations["SessionController_login"]["requestBody"]["content"]["application/json"];
type IdentityResult =
  | { profile: Profile; challengeToken?: never }
  | { profile?: never; challengeToken: string };
type Config = { extra: Transport };
export const restoreSession = createAsyncThunk<Profile | null, void, Config>(
  "identity/restoreSession",
  async (_, { extra }) => {
    try {
      await extra.refresh();
      return apiData(await extra.client.GET("/identity/me"));
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        extra.clear();
        return null;
      }
      throw error;
    }
  },
);
export const signIn = createAsyncThunk<IdentityResult, Login, Config>(
  "identity/signIn",
  async (body, { extra, dispatch }) => {
    const result = apiData(
      await extra.client.POST("/identity/sessions/login", { body }),
    );
    if ("challengeToken" in result)
      return { challengeToken: result.challengeToken };
    dispatch(clearUserData());
    extra.accept(result);
    return { profile: apiData(await extra.client.GET("/identity/me")) };
  },
);
export const validateOtp = createAsyncThunk<
  Profile,
  { challengeToken: string; code: string },
  Config
>("identity/validateOtp", async (body, { extra, dispatch }) => {
  const tokens = apiData(
    await extra.client.POST("/identity/sessions/validate-otp", { body }),
  );
  dispatch(clearUserData());
  extra.accept(tokens);
  return apiData(await extra.client.GET("/identity/me"));
});
export const signOut = createAsyncThunk<void, void, Config>(
  "identity/signOut",
  async (_, { extra, dispatch }) => {
    apiData(await extra.client.POST("/identity/sessions/logout", {}));
    extra.clear();
    dispatch(clearUserData());
  },
);
export const updateProfile = createAsyncThunk<
  Profile,
  operations["ProfileController_update"]["requestBody"]["content"]["application/json"],
  Config
>("identity/updateProfile", async (body, { extra }) =>
  apiData(await extra.client.PATCH("/identity/me", { body })),
);
export const loadSessions = createAsyncThunk<
  components["schemas"]["SessionController_list"],
  void,
  Config
>("identity/loadSessions", async (_, { extra }) =>
  apiData(await extra.client.GET("/identity/sessions")),
);
export const revokeSession = createAsyncThunk<void, string, Config>(
  "identity/revokeSession",
  async (sessionId, { extra }) => {
    apiData(
      await extra.client.DELETE("/identity/sessions/{sessionId}", {
        params: { path: { sessionId } },
      }),
    );
  },
);
