import { clearUserData, sessionExpired } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import { SessionStatus } from "../enums/session-status";
import type { IdentityState } from "../interfaces/identity-state";
import {
  loadSessions,
  restoreSession,
  revokeSession,
  signIn,
  signOut,
  updateProfile,
  validateOtp,
} from "../thunks/identity-thunks";
import {
  changePassword,
  reauthenticate,
  setTwoFactor,
  signOutAll,
} from "../thunks/security-thunks";
const initialState: IdentityState = {
  profile: null,
  status: SessionStatus.Idle,
  error: null,
};
const identitySlice = createSlice({
  name: "identity",
  initialState,
  reducers: {
    clearIdentityFeedback: (state) => {
      state.error = null;
      state.notice = undefined;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionExpired, () => ({
      ...initialState,
      status: "anonymous",
      error: "Your session has expired. Sign in again.",
    }));
    builder.addCase(clearUserData, (state) => {
      state.sessions = undefined;
      state.sessionsLoading = false;
      state.sessionsError = undefined;
      state.sessionsRequestId = undefined;
      state.revokingSessionId = undefined;
      state.sessionMutationRequestId = undefined;
      state.notice = undefined;
    });
    builder.addCase(changePassword.fulfilled, () => ({
      ...initialState,
      status: "anonymous",
      notice: "Password changed. Sign in with your new password.",
    }));
    builder.addCase(signOutAll.fulfilled, () => ({
      ...initialState,
      status: "anonymous",
      notice: "You’re signed out on all devices. Sign in to continue.",
    }));
    builder.addCase(reauthenticate.fulfilled, (state) => {
      state.saving = false;
      state.notice = "Identity verified.";
    });
    builder.addCase(setTwoFactor.fulfilled, (state, action) => {
      if (state.profile) state.profile.twoFactorEnabled = action.meta.arg;
    });
    builder.addCase(restoreSession.pending, (state) => {
      state.restoring = true;
      state.status = "loading";
      state.error = null;
    });
    builder.addCase(restoreSession.fulfilled, (state, action) => {
      state.restoring = false;
      state.error = null;
      state.profile = action.payload;
      state.status = action.payload ? "authenticated" : "anonymous";
    });
    builder.addCase(restoreSession.rejected, (state, action) => {
      state.restoring = false;
      state.status = "unavailable";
      state.error = action.error.message ?? "Session unavailable";
    });
    builder.addCase(signIn.pending, (state) => {
      state.status = "loading";
      state.error = null;
    });
    builder.addCase(signIn.fulfilled, (state, action) => {
      state.profile = action.payload.profile ?? null;
      state.challengeToken = action.payload.challengeToken;
      state.status = state.profile ? "authenticated" : "anonymous";
    });
    builder.addCase(signIn.rejected, (state, action) => {
      state.status = "anonymous";
      state.error = action.error.message ?? "Sign in failed";
    });
    builder.addCase(validateOtp.pending, (state) => {
      state.status = "loading";
      state.error = null;
    });
    builder.addCase(validateOtp.fulfilled, (state, action) => {
      state.profile = action.payload;
      state.status = "authenticated";
      state.challengeToken = undefined;
    });
    builder.addCase(validateOtp.rejected, (state, action) => {
      state.status = "anonymous";
      state.error = action.error.message ?? "Verification failed";
    });
    builder.addCase(signOut.fulfilled, () => ({
      ...initialState,
      status: "anonymous",
    }));
    builder.addCase(signOut.rejected, (state, action) => {
      state.error = action.error.message ?? "Sign out failed. Please retry.";
    });
    builder.addCase(updateProfile.pending, (state) => {
      state.saving = true;
      state.error = null;
      state.notice = undefined;
    });
    builder.addCase(updateProfile.fulfilled, (state, action) => {
      state.profile = action.payload;
      state.saving = false;
      state.notice = "Profile saved";
    });
    builder.addCase(updateProfile.rejected, (state, action) => {
      state.saving = false;
      state.error = action.error.message ?? "Profile update failed";
    });
    builder.addCase(loadSessions.pending, (state, action) => {
      state.sessionsRequestId = action.meta.requestId;
      state.sessionsLoading = true;
      state.sessionsError = undefined;
    });
    builder.addCase(loadSessions.fulfilled, (state, action) => {
      if (state.sessionsRequestId !== action.meta.requestId) return;
      state.sessions = action.payload;
      state.sessionsLoading = false;
    });
    builder.addCase(loadSessions.rejected, (state, action) => {
      if (state.sessionsRequestId !== action.meta.requestId) return;
      state.sessionsLoading = false;
      if (!action.meta.aborted)
        state.sessionsError = action.error.message ?? "Sessions unavailable";
    });
    builder.addCase(revokeSession.pending, (state, action) => {
      state.revokingSessionId = action.meta.arg;
      state.sessionMutationRequestId = action.meta.requestId;
      state.error = null;
      state.notice = undefined;
    });
    builder.addCase(revokeSession.fulfilled, (state, action) => {
      if (state.sessionMutationRequestId !== action.meta.requestId) return;
      state.revokingSessionId = undefined;
      state.sessions = state.sessions?.filter(
        (session) => session.id !== action.meta.arg,
      );
      state.notice = "Device signed out.";
    });
    builder.addCase(revokeSession.rejected, (state, action) => {
      if (state.sessionMutationRequestId !== action.meta.requestId) return;
      state.revokingSessionId = undefined;
      state.error = action.error.message ?? "Device sign-out failed";
    });
    builder.addMatcher(
      isAnyOf(
        reauthenticate.pending,
        changePassword.pending,
        setTwoFactor.pending,
        signOutAll.pending,
      ),
      (state) => {
        state.saving = true;
        state.error = null;
        state.notice = undefined;
      },
    );
    builder.addMatcher(isAnyOf(setTwoFactor.fulfilled), (state) => {
      state.saving = false;
      state.notice = "Security change completed.";
    });
    builder.addMatcher(
      isAnyOf(
        reauthenticate.rejected,
        changePassword.rejected,
        setTwoFactor.rejected,
        signOutAll.rejected,
      ),
      (state, action) => {
        state.saving = false;
        state.error = action.error.message ?? "Security action failed";
      },
    );
  },
});
export const { clearIdentityFeedback } = identitySlice.actions;
export default identitySlice.reducer;
