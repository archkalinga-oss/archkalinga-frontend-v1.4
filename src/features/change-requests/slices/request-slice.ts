import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { RequestState } from "../interfaces/request-state";
import {
  commandChangeRequest,
  createChangeRequest,
  downloadRequestAttachment,
  editRequestMessage,
  loadChangeRequest,
  loadChangeRequests,
  loadRequestImpactMap,
  loadRequestMessages,
  sendRequestMessage,
} from "../thunks/request-thunks";

const initialState: RequestState = {
  messages: [],
  list: { items: [], hasMore: false },
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "requests",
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
    builder.addCase(loadChangeRequests.pending, (state, action) => {
      if (!action.meta.arg.offset) state.list = { items: [], hasMore: false };
      state.listRequest = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
      if (state.listTaskId !== action.meta.arg.taskId) {
        state.detail = undefined;
        state.messages = [];
        state.impactMap = undefined;
      }
      state.listTaskId = action.meta.arg.taskId;
    });
    builder.addCase(loadChangeRequests.fulfilled, (state, action) => {
      if (state.listRequest !== action.meta.requestId) return;
      state.list = {
        ...action.payload,
        items: action.meta.arg.offset
          ? [...state.list.items, ...action.payload.items]
          : action.payload.items,
      };
      state.loading = false;
    });
    builder.addCase(loadChangeRequests.rejected, (state, action) => {
      if (state.listRequest !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.error.message;
    });
    builder.addCase(loadChangeRequest.pending, (state, action) => {
      state.detailRequest = action.meta.requestId;
      if (state.detail?.id !== action.meta.arg.requestId) {
        state.detail = undefined;
        state.messages = [];
        state.impactMap = undefined;
      }
      state.error = undefined;
    });
    builder.addCase(loadChangeRequest.fulfilled, (state, action) => {
      if (state.detailRequest === action.meta.requestId)
        state.detail = action.payload;
    });
    builder.addCase(loadChangeRequest.rejected, (state, action) => {
      if (state.detailRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadRequestMessages.pending, (state, action) => {
      state.messageRequest = action.meta.requestId;
    });
    builder.addCase(loadRequestMessages.fulfilled, (state, action) => {
      if (state.messageRequest === action.meta.requestId)
        state.messages = action.meta.arg.offset
          ? [...state.messages, ...action.payload]
          : action.payload;
    });
    builder.addCase(loadRequestMessages.rejected, (state, action) => {
      if (state.messageRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadRequestImpactMap.pending, (state, action) => {
      state.impactRequest = action.meta.requestId;
      state.impactMap = undefined;
    });
    builder.addCase(loadRequestImpactMap.fulfilled, (state, action) => {
      if (state.impactRequest === action.meta.requestId)
        state.impactMap = action.payload;
    });
    builder.addCase(loadRequestImpactMap.rejected, (state, action) => {
      if (state.impactRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(
        createChangeRequest.pending,
        commandChangeRequest.pending,
        sendRequestMessage.pending,
        editRequestMessage.pending,
        downloadRequestAttachment.pending,
      ),
      (state, action) => {
        state.saving = true;
        state.mutationRequest = action.meta.requestId;
        state.error = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        createChangeRequest.fulfilled,
        commandChangeRequest.fulfilled,
        sendRequestMessage.fulfilled,
        editRequestMessage.fulfilled,
        downloadRequestAttachment.fulfilled,
      ),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.version++;
      },
    );
    builder.addMatcher(
      isAnyOf(
        createChangeRequest.rejected,
        commandChangeRequest.rejected,
        sendRequestMessage.rejected,
        editRequestMessage.rejected,
        downloadRequestAttachment.rejected,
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
