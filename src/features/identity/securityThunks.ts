import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
import { clearUserData } from "@/store/events";
export const reauthenticate = createAppThunk(
  "identity/reauthenticate",
  async (password: string, { extra }) =>
    apiData(
      await extra.client.POST("/identity/sessions/reauthenticate", {
        body: { password },
      }),
    ),
);
export const changePassword = createAppThunk(
  "identity/changePassword",
  async (
    {
      currentPassword,
      newPassword,
    }: { currentPassword: string; newPassword: string },
    { extra, dispatch },
  ) => {
    apiData(
      await extra.client.POST("/identity/accounts/change-password", {
        body: { currentPassword, newPassword },
      }),
    );
    extra.clear();
    dispatch(clearUserData());
  },
);
export const setTwoFactor = createAppThunk(
  "identity/setTwoFactor",
  async (enabled: boolean, { extra }) =>
    apiData(
      await extra.client.PATCH("/identity/sessions/two-factor", {
        body: { enabled },
      }),
    ),
);
export const signOutAll = createAppThunk(
  "identity/signOutAll",
  async (_, { extra, dispatch }) => {
    apiData(await extra.client.POST("/identity/sessions/logout-all"));
    extra.clear();
    dispatch(clearUserData());
  },
);
