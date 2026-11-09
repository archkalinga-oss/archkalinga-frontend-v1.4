import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import {
  restoreSession,
  signIn,
  signOut,
  validateOtp,
  updateProfile,
  loadSessions,
  revokeSession,
} from "./identityThunks";
import { sessionExpired, clearUserData } from "@/store/events";
import {
  reauthenticate,
  changePassword,
  setTwoFactor,
  signOutAll,
} from "./securityThunks";
const initialState: {
  sessions?: components["schemas"]["SessionController_list"];
  sessionsLoading?: boolean;
  sessionsError?: string;
  sessionsRequestId?: string;
  revokingSessionId?: string;
  sessionMutationRequestId?: string;
  saving?: boolean;
  restoring?: boolean;
  notice?: string;
  profile: components["schemas"]["ProfileController_me"] | null;
  status: "idle" | "loading" | "authenticated" | "anonymous" | "unavailable";
  error: string | null;
  challengeToken?: string;
} = { profile: null, status: "idle", error: null };
const identitySlice = createSlice({
  name: "identity",
  initialState,
  reducers: {
    clearIdentityFeedback: (s) => {
      s.error = null;
      s.notice = undefined;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionExpired, () => ({
      ...initialState,
      status: "anonymous",
      error: "Your session has expired. Sign in again.",
    }));
    builder.addCase(clearUserData, (s) => {
      s.sessions = undefined;
      s.sessionsLoading = false;
      s.sessionsError = undefined;
      s.sessionsRequestId = undefined;
      s.revokingSessionId = undefined;
      s.sessionMutationRequestId = undefined;
      s.notice = undefined;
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
    builder.addCase(reauthenticate.fulfilled, (s) => {
      s.saving = false;
      s.notice = "Identity verified.";
    });
    builder.addCase(setTwoFactor.fulfilled, (s, a) => {
      if (s.profile) s.profile.twoFactorEnabled = a.meta.arg;
    });
    builder.addCase(restoreSession.pending, (s) => {
      s.restoring = true;
      s.status = "loading";
      s.error = null;
    });
    builder.addCase(restoreSession.fulfilled, (s, a) => {
      s.restoring = false;
      s.error = null;
      s.profile = a.payload;
      s.status = a.payload ? "authenticated" : "anonymous";
    });
    builder.addCase(restoreSession.rejected, (s, a) => {
      s.restoring = false;
      s.status = "unavailable";
      s.error = a.error.message ?? "Session unavailable";
    });
    builder.addCase(signIn.pending, (s) => {
      s.status = "loading";
      s.error = null;
    });
    builder.addCase(signIn.fulfilled, (s, a) => {
      s.profile = a.payload.profile ?? null;
      s.challengeToken = a.payload.challengeToken;
      s.status = s.profile ? "authenticated" : "anonymous";
    });
    builder.addCase(signIn.rejected, (s, a) => {
      s.status = "anonymous";
      s.error = a.error.message ?? "Sign in failed";
    });
    builder.addCase(validateOtp.pending, (s) => {
      s.status = "loading";
      s.error = null;
    });
    builder.addCase(validateOtp.fulfilled, (s, a) => {
      s.profile = a.payload;
      s.status = "authenticated";
      s.challengeToken = undefined;
    });
    builder.addCase(validateOtp.rejected, (s, a) => {
      s.status = "anonymous";
      s.error = a.error.message ?? "Verification failed";
    });
    builder.addCase(signOut.fulfilled, () => ({
      ...initialState,
      status: "anonymous",
    }));
    builder.addCase(signOut.rejected, (s, a) => {
      s.error = a.error.message ?? "Sign out failed. Please retry.";
    });
    builder.addCase(updateProfile.pending, (s) => {
      s.saving = true;
      s.error = null;
      s.notice = undefined;
    });
    builder.addCase(updateProfile.fulfilled, (s, a) => {
      s.profile = a.payload;
      s.saving = false;
      s.notice = "Profile saved";
    });
    builder.addCase(updateProfile.rejected, (s, a) => {
      s.saving = false;
      s.error = a.error.message ?? "Profile update failed";
    });
    builder.addCase(loadSessions.pending, (s, a) => {
      s.sessionsRequestId = a.meta.requestId;
      s.sessionsLoading = true;
      s.sessionsError = undefined;
    });
    builder.addCase(loadSessions.fulfilled, (s, a) => {
      if (s.sessionsRequestId !== a.meta.requestId) return;
      s.sessions = a.payload;
      s.sessionsLoading = false;
    });
    builder.addCase(loadSessions.rejected, (s, a) => {
      if (s.sessionsRequestId !== a.meta.requestId) return;
      s.sessionsLoading = false;
      if (!a.meta.aborted)
        s.sessionsError = a.error.message ?? "Sessions unavailable";
    });
    builder.addCase(revokeSession.pending, (s, a) => {
      s.revokingSessionId = a.meta.arg;
      s.sessionMutationRequestId = a.meta.requestId;
      s.error = null;
      s.notice = undefined;
    });
    builder.addCase(revokeSession.fulfilled, (s, a) => {
      if (s.sessionMutationRequestId !== a.meta.requestId) return;
      s.revokingSessionId = undefined;
      s.sessions = s.sessions?.filter((session) => session.id !== a.meta.arg);
      s.notice = "Device signed out.";
    });
    builder.addCase(revokeSession.rejected, (s, a) => {
      if (s.sessionMutationRequestId !== a.meta.requestId) return;
      s.revokingSessionId = undefined;
      s.error = a.error.message ?? "Device sign-out failed";
    });
    builder.addMatcher(
      isAnyOf(
        reauthenticate.pending,
        changePassword.pending,
        setTwoFactor.pending,
        signOutAll.pending,
      ),
      (s) => {
        s.saving = true;
        s.error = null;
        s.notice = undefined;
      },
    );
    builder.addMatcher(isAnyOf(setTwoFactor.fulfilled), (s) => {
      s.saving = false;
      s.notice = "Security change completed.";
    });
    builder.addMatcher(
      isAnyOf(
        reauthenticate.rejected,
        changePassword.rejected,
        setTwoFactor.rejected,
        signOutAll.rejected,
      ),
      (s, a) => {
        s.saving = false;
        s.error = a.error.message ?? "Security action failed";
      },
    );
  },
});
export const { clearIdentityFeedback } = identitySlice.actions;
export default identitySlice.reducer;
