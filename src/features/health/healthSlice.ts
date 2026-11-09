import { createSlice } from "@reduxjs/toolkit";
import { createAppThunk } from "@/store/createAppThunk";
import { apiData } from "@/shared/api/client";
export const checkBackend = createAppThunk(
  "health/checkBackend",
  async (_, { extra, signal }) => {
    const [live, ready] = await Promise.all([
      extra.client.GET("/health/live", { signal }).then(apiData),
      extra.client.GET("/health/ready", { signal }).then(apiData),
    ]);
    return { live: live.status, ready: ready.status };
  },
);
const initialState: {
  loading: boolean;
  requestId?: string;
  available?: boolean;
  error?: string;
} = { loading: false };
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
        action.payload.live === "ok" && action.payload.ready === "ready";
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
