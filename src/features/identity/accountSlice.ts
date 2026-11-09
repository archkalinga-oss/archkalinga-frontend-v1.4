import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import {
  resendVerification,
  signUp,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "./accountThunks";
import { clearUserData } from "@/store/events";
const initialState: {
  saving: boolean;
  requestId?: string;
  error?: string;
  notice?: string;
  completed?:
    | "signup"
    | "verify"
    | "forgot-password"
    | "reset-password"
    | "resend";
} = { saving: false };
const slice = createSlice({
  name: "account",
  initialState,
  reducers: { clearAccountFeedback: () => initialState },
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState);
    b.addMatcher(
      isAnyOf(
        resendVerification.pending,
        signUp.pending,
        verifyEmail.pending,
        requestPasswordReset.pending,
        resetPassword.pending,
      ),
      (s, a) => {
        s.saving = true;
        s.requestId = a.meta.requestId;
        s.error = undefined;
        s.notice = undefined;
        s.completed = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        resendVerification.fulfilled,
        signUp.fulfilled,
        verifyEmail.fulfilled,
        requestPasswordReset.fulfilled,
        resetPassword.fulfilled,
      ),
      (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.saving = false;
        s.completed = verifyEmail.fulfilled.match(a)
          ? "verify"
          : resetPassword.fulfilled.match(a)
            ? "reset-password"
            : signUp.fulfilled.match(a)
              ? "signup"
              : requestPasswordReset.fulfilled.match(a)
                ? "forgot-password"
                : "resend";
        s.notice = verifyEmail.fulfilled.match(a)
          ? "Email verified. You can now sign in."
          : resetPassword.fulfilled.match(a)
            ? "Password updated. Sign in with your new password."
            : signUp.fulfilled.match(a)
              ? "Check your inbox for a verification code, then verify your email to sign in."
              : requestPasswordReset.fulfilled.match(a)
                ? "If an account uses this address, a password reset email is on its way."
                : "If verification is needed, a new code is on its way. Check your inbox.";
      },
    );
    b.addMatcher(
      isAnyOf(
        resendVerification.rejected,
        signUp.rejected,
        verifyEmail.rejected,
        requestPasswordReset.rejected,
        resetPassword.rejected,
      ),
      (s, a) => {
        if (s.requestId !== a.meta.requestId) return;
        s.saving = false;
        s.error = a.error.message;
      },
    );
  },
});
export const { clearAccountFeedback } = slice.actions;
export default slice.reducer;
