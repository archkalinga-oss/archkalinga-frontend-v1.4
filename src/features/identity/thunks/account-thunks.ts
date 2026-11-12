import { apiData } from "@/shared/api/client";
import { createAppThunk } from "@/store/createAppThunk";
import type {
  PasswordResetRequestInput,
  ResendVerificationInput,
  ResetPasswordInput,
  SignUpInput,
  VerifyEmailInput,
} from "../interfaces/account-requests";
export const signUp = createAppThunk(
  "account/signUp",
  async (body: SignUpInput, { extra }) =>
    apiData(await extra.client.POST("/identity/accounts/signup", { body })),
);
export const verifyEmail = createAppThunk(
  "account/verifyEmail",
  async (body: VerifyEmailInput, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/verify-email", { body }),
    ),
);
export const requestPasswordReset = createAppThunk(
  "account/requestPasswordReset",
  async (body: PasswordResetRequestInput, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/forgot-password", { body }),
    ),
);
export const resetPassword = createAppThunk(
  "account/resetPassword",
  async (body: ResetPasswordInput, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/reset-password", { body }),
    ),
);

export const resendVerification = createAppThunk(
  "account/resendVerification",
  async (body: ResendVerificationInput, { extra }) =>
    apiData(
      await extra.client.POST("/identity/accounts/resend-verification", {
        body,
      }),
    ),
);
