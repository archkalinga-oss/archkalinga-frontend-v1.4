import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import { clearUserData, changeProject, changeWorkspace } from "@/store/events";
import type { ScopeDetail, ScopeMember } from "./api/access-api";
import {
  loadAccess,
  createRole,
  updateRole,
  deleteRole,
  updateMembership,
  inviteMember,
  revokeInvitation,
  decideInvitation,
  transferOwnership,
} from "./accessThunks";
type State = {
  detail?: ScopeDetail;
  members: ScopeMember[];
  requestId?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  notice?: string;
  createdInvitation?: string;
  version: number;
};
const initialState: State = {
  members: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "access",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialState,
        version: s.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState)
      .addCase(changeProject, () => initialState);
    b.addCase(loadAccess.pending, (s, a) => {
      s.requestId = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadAccess.fulfilled, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.detail = a.payload.detail;
      s.members = a.payload.members;
      s.loading = false;
    });
    b.addCase(loadAccess.rejected, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.loading = false;
      s.detail = undefined;
      s.members = [];
      s.error = a.error.message;
    });
    b.addCase(inviteMember.fulfilled, (s, a) => {
      if (s.mutationRequest === a.meta.requestId)
        s.createdInvitation = a.payload.id;
    });
    b.addMatcher(
      isAnyOf(
        createRole.pending,
        updateRole.pending,
        deleteRole.pending,
        updateMembership.pending,
        inviteMember.pending,
        revokeInvitation.pending,
        decideInvitation.pending,
        transferOwnership.pending,
      ),
      (s, a) => {
        s.mutationRequest = a.meta.requestId;
        s.saving = true;
        s.error = undefined;
        s.notice = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        createRole.fulfilled,
        updateRole.fulfilled,
        deleteRole.fulfilled,
        updateMembership.fulfilled,
        inviteMember.fulfilled,
        revokeInvitation.fulfilled,
        decideInvitation.fulfilled,
        transferOwnership.fulfilled,
      ),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.version++;
        s.notice = "Change saved. Current access has been reloaded.";
      },
    );
    b.addMatcher(
      isAnyOf(
        createRole.rejected,
        updateRole.rejected,
        deleteRole.rejected,
        updateMembership.rejected,
        inviteMember.rejected,
        revokeInvitation.rejected,
        decideInvitation.rejected,
        transferOwnership.rejected,
      ),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.error = a.error.message;
      },
    );
  },
});
export default slice.reducer;
