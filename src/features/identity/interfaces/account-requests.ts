import type { operations } from "@/shared/api/schema";
export type SignUpInput =
  operations["AccountController_signup"]["requestBody"]["content"]["application/json"];
export type VerifyEmailInput =
  operations["AccountController_verifyEmail"]["requestBody"]["content"]["application/json"];
export type PasswordResetRequestInput =
  operations["AccountController_forgotPassword"]["requestBody"]["content"]["application/json"];
export type ResetPasswordInput =
  operations["AccountController_resetPassword"]["requestBody"]["content"]["application/json"];
export type ResendVerificationInput =
  operations["AccountController_resend"]["requestBody"]["content"]["application/json"];
