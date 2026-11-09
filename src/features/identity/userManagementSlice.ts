import { createSlice } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import {
  clearUserData,
  changeWorkspace,
  clearAuthorizedViews,
} from "@/store/events";
import {
  discoverPeople,
  loadAdminUsers,
  loadUserOffboarding,
  setUserDisabled,
} from "./userManagementThunks";
type State = {
  people: components["schemas"]["ProfileController_discovery"];
  users: components["schemas"]["ProfileController_users"];
  offboarding?: components["schemas"]["ProfileController_offboarding"];
  requestId?: string;
  offboardingRequest?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
const initialState: State = {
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
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialState,
        version: s.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState);
    b.addCase(discoverPeople.pending, (s, a) => {
      s.requestId = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(discoverPeople.fulfilled, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.people = a.meta.arg.offset ? [...s.people, ...a.payload] : a.payload;
      s.loading = false;
    });
    b.addCase(discoverPeople.rejected, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addCase(loadAdminUsers.pending, (s, a) => {
      s.requestId = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadAdminUsers.fulfilled, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.users = a.meta.arg.offset ? [...s.users, ...a.payload] : a.payload;
      s.loading = false;
    });
    b.addCase(loadAdminUsers.rejected, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addCase(loadUserOffboarding.pending, (s, a) => {
      s.offboardingRequest = a.meta.requestId;
      s.offboarding = undefined;
    });
    b.addCase(loadUserOffboarding.fulfilled, (s, a) => {
      if (s.offboardingRequest === a.meta.requestId) s.offboarding = a.payload;
    });
    b.addCase(loadUserOffboarding.rejected, (s, a) => {
      if (s.offboardingRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(setUserDisabled.pending, (s, a) => {
      s.mutationRequest = a.meta.requestId;
      s.saving = true;
      s.error = undefined;
    });
    b.addCase(setUserDisabled.fulfilled, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      s.saving = false;
      s.version++;
    });
    b.addCase(setUserDisabled.rejected, (s, a) => {
      if (s.mutationRequest !== a.meta.requestId) return;
      s.saving = false;
      s.error = a.error.message;
    });
  },
});
export default slice.reducer;
