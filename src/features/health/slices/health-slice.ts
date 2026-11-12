import { createSlice } from "@reduxjs/toolkit";
import { BackendStatus } from "../enums/backend-status";
import type { HealthState } from "../interfaces/health-state";
import { checkBackend } from "../thunks/health-thunks";
const initialState: HealthState = { loading: false };
const slice = createSlice({
  name: "health",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(checkBackend.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(checkBackend.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.available =
        action.payload.live === BackendStatus.Live &&
        action.payload.ready === BackendStatus.Ready;
    });
    builder.addCase(checkBackend.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.available = false;
      state.error = action.error.message;
    });
  },
});
export default slice.reducer;
