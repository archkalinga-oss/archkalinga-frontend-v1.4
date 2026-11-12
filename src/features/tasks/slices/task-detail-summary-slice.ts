import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice } from "@reduxjs/toolkit";
import type { DetailFactsState } from "../interfaces/task-detail-summary-state";
import { taskDetailSummaryKey } from "../selectors/task-detail-summary-selectors";
import { loadTaskDetailSummary } from "../thunks/task-detail-summary-thunks";

const initial: DetailFactsState = { entries: {}, requests: {}, version: 0 };
const slice = createSlice({
  name: "detailFacts",
  initialState: initial,
  reducers: {},
  extraReducers: (builder) => {
    for (const event of [
      clearUserData,
      clearAuthorizedViews,
      changeProject,
      changeWorkspace,
    ])
      builder.addCase(event, (state) => ({
        ...initial,
        version: state.version + 1,
      }));
    builder.addCase(loadTaskDetailSummary.pending, (state, action) => {
      state.requests[
        taskDetailSummaryKey(action.meta.arg.taskId, action.meta.arg.itemId)
      ] = action.meta.requestId;
    });
    builder.addCase(loadTaskDetailSummary.fulfilled, (state, action) => {
      const key = taskDetailSummaryKey(
        action.meta.arg.taskId,
        action.meta.arg.itemId,
      );
      if (state.requests[key] === action.meta.requestId)
        state.entries[key] = action.payload;
    });
  },
});
export default slice.reducer;
