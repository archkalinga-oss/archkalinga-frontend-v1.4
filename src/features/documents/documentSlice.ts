import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import { clearUserData, changeWorkspace, changeProject } from "@/store/events";
import {
  loadTaskDocuments,
  loadDocumentPreview,
  defineTaskDocument,
  loadDocumentHistory,
  uploadDocumentVersion,
  downloadDocumentVersion,
  reviseDocumentDefinition,
  deleteDocumentDefinition,
  referenceDocumentVersion,
  tombstoneDocumentVersion,
} from "./documentThunks";
type State = {
  previewErrors: Record<string, boolean>;
  previews: Record<
    string,
    components["schemas"]["DocumentsController_history"]["currentVersion"]
  >;
  previewRequests: Record<string, string>;
  list: components["schemas"]["DocumentsController_list"];
  history?: components["schemas"]["DocumentsController_history"];
  requestId?: string;
  historyRequest?: string;
  savingRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  version: number;
};
const initialState: State = {
  previewErrors: {},
  previews: {},
  previewRequests: {},
  list: [],
  loading: false,
  saving: false,
  version: 0,
};
const slice = createSlice({
  name: "documents",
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
    b.addCase(loadTaskDocuments.pending, (s, a) => {
      if (!a.meta.arg.offset) {
        s.list = [];
        s.history = undefined;
      }
      s.requestId = a.meta.requestId;
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadTaskDocuments.fulfilled, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.list = a.meta.arg.offset ? [...s.list, ...a.payload] : a.payload;
      s.loading = false;
    });
    b.addCase(loadTaskDocuments.rejected, (s, a) => {
      if (s.requestId !== a.meta.requestId) return;
      s.loading = false;
      s.error = a.meta.aborted ? undefined : a.error.message;
    });
    b.addCase(loadDocumentPreview.pending, (s, a) => {
      s.previewRequests[a.meta.arg.id] = a.meta.requestId;
      delete s.previewErrors[a.meta.arg.id];
    });
    b.addCase(loadDocumentPreview.fulfilled, (s, a) => {
      if (s.previewRequests[a.meta.arg.id] === a.meta.requestId)
        s.previews[a.meta.arg.id] = a.payload.currentVersion;
    });
    b.addCase(loadDocumentPreview.rejected, (s, a) => {
      if (
        s.previewRequests[a.meta.arg.id] === a.meta.requestId &&
        !a.meta.aborted
      )
        s.previewErrors[a.meta.arg.id] = true;
    });
    b.addCase(loadDocumentHistory.pending, (s, a) => {
      s.history = undefined;
      s.error = undefined;
      s.historyRequest = a.meta.requestId;
    });
    b.addCase(loadDocumentHistory.fulfilled, (s, a) => {
      if (s.historyRequest === a.meta.requestId) s.history = a.payload;
    });
    b.addCase(loadDocumentHistory.rejected, (s, a) => {
      if (s.historyRequest === a.meta.requestId)
        s.error = a.meta.aborted ? undefined : a.error.message;
    });
    b.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.pending,
        deleteDocumentDefinition.pending,
        referenceDocumentVersion.pending,
        tombstoneDocumentVersion.pending,
        defineTaskDocument.pending,
        uploadDocumentVersion.pending,
        downloadDocumentVersion.pending,
      ),
      (s, a) => {
        s.savingRequest = a.meta.requestId;
        s.saving = true;
        s.error = undefined;
      },
    );
    b.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.fulfilled,
        deleteDocumentDefinition.fulfilled,
        referenceDocumentVersion.fulfilled,
        tombstoneDocumentVersion.fulfilled,
        defineTaskDocument.fulfilled,
        uploadDocumentVersion.fulfilled,
        downloadDocumentVersion.fulfilled,
      ),
      (s, a) => {
        if (s.savingRequest === a.meta.requestId) {
          s.saving = false;
          s.version++;
        }
      },
    );
    b.addMatcher(
      isAnyOf(
        reviseDocumentDefinition.rejected,
        deleteDocumentDefinition.rejected,
        referenceDocumentVersion.rejected,
        tombstoneDocumentVersion.rejected,
        defineTaskDocument.rejected,
        uploadDocumentVersion.rejected,
        downloadDocumentVersion.rejected,
      ),
      (s, a) => {
        if (s.savingRequest === a.meta.requestId) {
          s.saving = false;
          s.error = a.meta.aborted ? undefined : a.error.message;
        }
      },
    );
  },
});
export default slice.reducer;
