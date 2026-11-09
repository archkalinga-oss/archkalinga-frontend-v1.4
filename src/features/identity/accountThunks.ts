import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
import type { operations } from "@/shared/api/schema";
type Input<K extends keyof operations> = operations[K] extends {
  requestBody: { content: { "application/json": infer T } };
}
  ? T
  : never;
export const signUp = createAppThunk(
  "account/signUp",
  async (body: Input<"AccountController_signup">, { extra }) =>
    apiData(await extra.client.POST("/identity/accounts/signup", { body })),
);
export const verifyEmail = createAppThunk(
  "account/verifyEmail",
  async (body: Input<"AccountController_verifyEmail">, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/verify-email", { body }),
    ),
);
export const requestPasswordReset = createAppThunk(
  "account/requestPasswordReset",
  async (body: Input<"AccountController_forgotPassword">, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/forgot-password", { body }),
    ),
);
export const resetPassword = createAppThunk(
  "account/resetPassword",
  async (body: Input<"AccountController_resetPassword">, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/reset-password", { body }),
    ),
);

export const resendVerification = createAppThunk(
  "account/resendVerification",
  async (body: Input<"AccountController_resend">, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/resend-verification", {
        body,
      }),
    ),
);
