import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import { clearUserData, changeWorkspace, changeProject } from "@/store/events";
import {
  loadChangeRequests,
  loadChangeRequest,
  createChangeRequest,
  commandChangeRequest,
  loadRequestMessages,
  sendRequestMessage,
  editRequestMessage,
  downloadRequestAttachment,
  loadRequestImpactMap,
} from "./requestThunks";
type State = {
  listTaskId?: string;
  messages: components["schemas"]["ChangeRequestsController_messages"];
  messageRequest?: string;
  impactRequest?: string;
  impactMap?: components["schemas"]["ChangeRequestsController_impactMap"];
  list: components["schemas"]["ChangeRequestsController_list"];
  detail?: components["schemas"]["ChangeRequestsController_read"];
  listRequest?: string;
  detailRequest?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
const initialState: State = {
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
  extraReducers: (b) => {
    b.addCase(clearUserData, () => initialState)
      .addCase(clearAuthorizedViews, (s) => ({
        ...initialState,
        version: s.version + 1,
      }))
      .addCase(changeWorkspace, () => initialState)
      .addCase(changeProject, () => initialState);
    b.addCase(loadChangeRequests.pending, (s, a) => {
      if (!a.meta.arg.offset) s.list = { items: [], hasMore: false };
      s.listRequest = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
      if (s.listTaskId !== a.meta.arg.taskId) {
        s.detail = undefined;
        s.messages = [];
        s.impactMap = undefined;
      }
      s.listTaskId = a.meta.arg.taskId;
    });
    b.addCase(loadChangeRequests.fulfilled, (s, a) => {
      if (s.listRequest !== a.meta.requestId) return;
      s.list = {
        ...a.payload,
        items: a.meta.arg.offset
          ? [...s.list.items, ...a.payload.items]
          : a.payload.items,
      };
      s.loading = false;
    });
    b.addCase(loadChangeRequests.rejected, (s, a) => {
      if (s.listRequest !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.error.message;
    });
    b.addCase(loadChangeRequest.pending, (s, a) => {
      s.detailRequest = a.meta.requestId;
      if (s.detail?.id !== a.meta.arg.requestId) {
        s.detail = undefined;
        s.messages = [];
        s.impactMap = undefined;
      }
      s.error = undefined;
    });
    b.addCase(loadChangeRequest.fulfilled, (s, a) => {
      if (s.detailRequest === a.meta.requestId) s.detail = a.payload;
    });
    b.addCase(loadChangeRequest.rejected, (s, a) => {
      if (s.detailRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadRequestMessages.pending, (s, a) => {
      s.messageRequest = a.meta.requestId;
    });
    b.addCase(loadRequestMessages.fulfilled, (s, a) => {
      if (s.messageRequest === a.meta.requestId)
        s.messages = a.meta.arg.offset
          ? [...s.messages, ...a.payload]
          : a.payload;
    });
    b.addCase(loadRequestMessages.rejected, (s, a) => {
      if (s.messageRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadRequestImpactMap.pending, (s, a) => {
      s.impactRequest = a.meta.requestId;
      s.impactMap = undefined;
    });
    b.addCase(loadRequestImpactMap.fulfilled, (s, a) => {
      if (s.impactRequest === a.meta.requestId) s.impactMap = a.payload;
    });
    b.addCase(loadRequestImpactMap.rejected, (s, a) => {
      if (s.impactRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addMatcher(
      isAnyOf(
        createChangeRequest.pending,
        commandChangeRequest.pending,
        sendRequestMessage.pending,
        editRequestMessage.pending,
        downloadRequestAttachment.pending,
      ),
      (s, a) => {
        s.saving = true;
        s.mutationRequest = a.meta.requestId;
        s.error = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        createChangeRequest.fulfilled,
        commandChangeRequest.fulfilled,
        sendRequestMessage.fulfilled,
        editRequestMessage.fulfilled,
        downloadRequestAttachment.fulfilled,
      ),
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.version++;
      },
    );
    b.addMatcher(
      isAnyOf(
        createChangeRequest.rejected,
        commandChangeRequest.rejected,
        sendRequestMessage.rejected,
        editRequestMessage.rejected,
        downloadRequestAttachment.rejected,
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
