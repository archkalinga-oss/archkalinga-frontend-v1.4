import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { DocumentState } from "../interfaces/document-state";
import {
  defineTaskDocument,
  deleteDocumentDefinition,
  downloadDocumentVersion,
  loadCurrentDocumentVersion,
  loadDocumentHistory,
  loadTaskDocuments,
  referenceDocumentVersion,
  reviseDocumentDefinition,
  tombstoneDocumentVersion,
  uploadDocumentVersion,
} from "../thunks/document-thunks";

const initialState: DocumentState = {
  currentVersionErrors: {},
  currentVersionsByDocumentId: {},
  currentVersionRequestIds: {},
  list: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "documents",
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
    builder.addCase(loadTaskDocuments.pending, (state, action) => {
      if (!action.meta.arg.offset) {
        state.list = [];
        if (state.history?.document.taskId !== action.meta.arg.taskId)
          state.history = undefined;
      }
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadTaskDocuments.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.list = action.meta.arg.offset
        ? [...state.list, ...action.payload]
        : action.payload;
      for (const row of action.payload)
        state.currentVersionsByDocumentId[row.document.id] = row.latestFile;
      state.loading = false;
    });
    builder.addCase(loadTaskDocuments.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      state.error = action.meta.aborted ? undefined : action.error.message;
    });
    builder.addCase(loadCurrentDocumentVersion.pending, (state, action) => {
      state.currentVersionRequestIds[action.meta.arg.id] =
        action.meta.requestId;
      delete state.currentVersionErrors[action.meta.arg.id];
    });
    builder.addCase(loadCurrentDocumentVersion.fulfilled, (state, action) => {
      if (
        state.currentVersionRequestIds[action.meta.arg.id] ===
        action.meta.requestId
      )
        state.currentVersionsByDocumentId[action.meta.arg.id] =
          action.payload.currentVersion;
    });
    builder.addCase(loadCurrentDocumentVersion.rejected, (state, action) => {
      if (
        state.currentVersionRequestIds[action.meta.arg.id] ===
          action.meta.requestId &&
        !action.meta.aborted
      )
        state.currentVersionErrors[action.meta.arg.id] = true;
    });
    builder.addCase(loadDocumentHistory.pending, (state, action) => {
      if (state.history?.document.id !== action.meta.arg.id)
        state.history = undefined;
      state.historyLoading = true;
      state.historyError = undefined;
      state.historyRequest = action.meta.requestId;
    });
    builder.addCase(loadDocumentHistory.fulfilled, (state, action) => {
      if (state.historyRequest === action.meta.requestId) {
        state.history = action.payload;
        state.historyLoading = false;
      }
    });
    builder.addCase(loadDocumentHistory.rejected, (state, action) => {
      if (state.historyRequest === action.meta.requestId) {
        state.historyLoading = false;
        state.historyError = action.meta.aborted
          ? undefined
          : action.error.message;
      }
    });
    builder.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.pending,
        deleteDocumentDefinition.pending,
        referenceDocumentVersion.pending,
        tombstoneDocumentVersion.pending,
        defineTaskDocument.pending,
        uploadDocumentVersion.pending,
        downloadDocumentVersion.pending,
      ),
      (state, action) => {
        state.savingRequest = action.meta.requestId;
        state.saving = true;
        state.error = undefined;
      },
    );
    builder.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.fulfilled,
        deleteDocumentDefinition.fulfilled,
        referenceDocumentVersion.fulfilled,
        tombstoneDocumentVersion.fulfilled,
        defineTaskDocument.fulfilled,
        uploadDocumentVersion.fulfilled,
        downloadDocumentVersion.fulfilled,
      ),
      (state, action) => {
        if (state.savingRequest === action.meta.requestId) {
          state.saving = false;
          state.version++;
        }
      },
    );
    builder.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.rejected,
        deleteDocumentDefinition.rejected,
        referenceDocumentVersion.rejected,
        tombstoneDocumentVersion.rejected,
        defineTaskDocument.rejected,
        uploadDocumentVersion.rejected,
        downloadDocumentVersion.rejected,
      ),
      (state, action) => {
        if (state.savingRequest === action.meta.requestId) {
          state.saving = false;
          state.error = action.meta.aborted ? undefined : action.error.message;
        }
      },
    );
  },
});
export default slice.reducer;
