import {
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice } from "@reduxjs/toolkit";
import type { UserManagementState } from "../interfaces/user-management-state";
import {
  discoverPeople,
  loadAdminUsers,
  loadUserOffboarding,
  setUserDisabled,
} from "../thunks/user-management-thunks";

const initialState: UserManagementState = {
  people: [],
  users: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "users",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (state) => ({
        ...initialState,
        version: state.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState);
    builder.addCase(discoverPeople.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(discoverPeople.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.people = action.meta.arg.offset
        ? [...state.people, ...action.payload]
        : action.payload;
      state.loading = false;
    });
    builder.addCase(discoverPeople.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addCase(loadAdminUsers.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadAdminUsers.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.users = action.meta.arg.offset
        ? [...state.users, ...action.payload]
        : action.payload;
      state.loading = false;
    });
    builder.addCase(loadAdminUsers.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addCase(loadUserOffboarding.pending, (state, action) => {
      state.offboardingRequest = action.meta.requestId;
      state.offboarding = undefined;
    });
    builder.addCase(loadUserOffboarding.fulfilled, (state, action) => {
      if (state.offboardingRequest === action.meta.requestId)
        state.offboarding = action.payload;
    });
    builder.addCase(loadUserOffboarding.rejected, (state, action) => {
      if (state.offboardingRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(setUserDisabled.pending, (state, action) => {
      state.mutationRequest = action.meta.requestId;
      state.saving = true;
      state.error = undefined;
    });
    builder.addCase(setUserDisabled.fulfilled, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      state.saving = false;
      state.version++;
    });
    builder.addCase(setUserDisabled.rejected, (state, action) => {
      if (state.mutationRequest !== action.meta.requestId) return;
      state.saving = false;
      state.error = action.error.message;
    });
  },
});
export default slice.reducer;
