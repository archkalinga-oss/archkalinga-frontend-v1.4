import { clearUserData } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { AccountState } from "../interfaces/account-state";
import {
  requestPasswordReset,
  resendVerification,
  resetPassword,
  signUp,
  verifyEmail,
} from "../thunks/account-thunks";
const initialState: AccountState = { saving: false };
const slice = createSlice({
  name: "account",
  initialState,
  reducers: { clearAccountFeedback: () => initialState },
  extraReducers: (builder) => {
    builder.addCase(clearUserData, () => initialState);
    builder.addMatcher(
      isAnyOf(
        resendVerification.pending,
        signUp.pending,
        verifyEmail.pending,
        requestPasswordReset.pending,
        resetPassword.pending,
      ),
      (state, action) => {
        state.saving = true;
        state.requestId = action.meta.requestId;
        state.error = undefined;
        state.notice = undefined;
        state.completed = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        resendVerification.fulfilled,
        signUp.fulfilled,
        verifyEmail.fulfilled,
        requestPasswordReset.fulfilled,
        resetPassword.fulfilled,
      ),
      (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.saving = false;
        state.completed = verifyEmail.fulfilled.match(action)
          ? "verify"
          : resetPassword.fulfilled.match(action)
            ? "reset-password"
            : signUp.fulfilled.match(action)
              ? "signup"
              : requestPasswordReset.fulfilled.match(action)
                ? "forgot-password"
                : "resend";
        state.notice = verifyEmail.fulfilled.match(action)
          ? "Email verified. You can now sign in."
          : resetPassword.fulfilled.match(action)
            ? "Password updated. Sign in with your new password."
            : signUp.fulfilled.match(action)
              ? "Check your inbox for a verification code, then verify your email to sign in."
              : requestPasswordReset.fulfilled.match(action)
                ? "If an account uses this address, a password reset email is on its way."
                : "If verification is needed, a new code is on its way. Check your inbox.";
      },
    );
    builder.addMatcher(
      isAnyOf(
        resendVerification.rejected,
        signUp.rejected,
        verifyEmail.rejected,
        requestPasswordReset.rejected,
        resetPassword.rejected,
      ),
      (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.saving = false;
        state.error = action.error.message;
      },
    );
  },
});
export const { clearAccountFeedback } = slice.actions;
export default slice.reducer;
