import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { AccessState } from "../interfaces/access-state";
import {
  createRole,
  decideInvitation,
  deleteRole,
  inviteMember,
  loadAccess,
  revokeInvitation,
  transferOwnership,
  updateMembership,
  updateRole,
} from "../thunks/access-thunks";

const initialState: AccessState = {
  members: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "access",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (state) => ({
        ...initialState,
        version: state.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState)
      .addCase(changeProject, () => initialState);
    builder.addCase(loadAccess.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
      state.errorCode = undefined;
      state.detail = undefined;
      state.members = [];
    });
    builder.addCase(loadAccess.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.detail = action.payload.detail;
      state.members = action.payload.members;
      state.loading = false;
    });
    builder.addCase(loadAccess.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.detail = undefined;
      state.members = [];
      state.error = action.error.message;
      state.errorCode = action.error.code;
    });
    builder.addCase(inviteMember.fulfilled, (state, action) => {
      if (state.mutationRequest === action.meta.requestId)
        state.createdInvitation = action.payload.id;
    });
    builder.addMatcher(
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
      (state, action) => {
        state.mutationRequest = action.meta.requestId;
        state.saving = true;
        state.error = undefined;
        state.notice = undefined;
      },
    );
    builder.addMatcher(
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
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.version++;
        state.notice = "Change saved. Current access has been reloaded.";
      },
    );
    builder.addMatcher(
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
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.error = action.error.message;
      },
    );
  },
});
export default slice.reducer;
