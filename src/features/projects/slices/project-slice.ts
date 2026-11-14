import { loadAccess } from "@/features/access/thunks/access-thunks";
import {
  changeProject,
  changeWorkspace,
  clearAuthorizedViews,
  clearUserData,
} from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { ProjectState } from "../interfaces/project-state";
import {
  createClassification,
  createStatus,
  deleteClassification,
  deleteStatus,
  loadAllClassifications,
  loadClassifications,
  updateClassification,
  updateProjectSettings,
  updateStatus,
  updateWorkspaceSettings,
} from "../thunks/project-settings-thunks";
import {
  createProject,
  createWorkspace,
  inviteProjectMember,
  loadProject,
  loadProjectMembers,
  loadProjectSummary,
  loadWorkspaceProjects,
  loadWorkspaces,
  loadWorkspaceDetail,
} from "../thunks/project-thunks";

const initialState: ProjectState = {
  members: [],
  settingsVersion: 0,
  classificationEntities: {},
  classificationIds: [],
  classificationKinds: {},
  saving: false,
  workspaces: [],
  workspaceStatus: "idle",
  workspaceListLoaded: false,
  projectListStatus: "idle",
  projects: [],
  workspaceId: "",
  projectId: "",
  loading: false,
};
const projectSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(clearAuthorizedViews, (state) => {
      state.workspaceDetail = undefined;
      state.workspaceDetailRequest = undefined;
      state.current = undefined;
      state.summary = undefined;
      state.members = [];
      state.classificationIds = [];
      state.classificationEntities = {};
      state.classificationKinds = {};
      state.settingsVersion++;
    });
    builder.addCase(clearUserData, () => initialState);
    builder.addCase(changeWorkspace, (state, action) => {
      state.loading = false;
      state.members = [];
      state.memberRequest = undefined;
      state.saving = false;
      state.mutationRequest = undefined;
      state.workspaceId = action.payload;
      state.projects = [];
      state.projectListStatus = "idle";
      state.workspaceDetail = undefined;
      state.workspaceDetailRequest = undefined;
      state.current = undefined;
      state.summary = undefined;
      state.projectId = "";
      state.pending = undefined;
      state.projectRequest = undefined;
      state.projectLoadFailed = false;
      state.error = undefined;
    });
    builder.addCase(changeProject, (state, action) => {
      state.projectId = action.payload;
      state.classificationIds = [];
      state.classificationEntities = {};
      state.classificationKinds = {};
      state.catalogRequest = undefined;
      state.current = undefined;
      state.members = [];
      state.memberRequest = undefined;
      state.mutationRequest = undefined;
      state.saving = false;
      state.projectRequest = undefined;
      state.projectLoadFailed = false;
    });
    builder.addCase(loadAccess.fulfilled, (state, action) => {
      if (
        action.meta.arg.kind === "workspace" &&
        action.meta.arg.id === state.workspaceId &&
        "discoveryEnabled" in action.payload.detail
      )
        state.workspaceDetail = action.payload.detail;
    });
    builder.addCase(loadWorkspaceDetail.pending, (state, action) => {
      state.workspaceDetailRequest = action.meta.requestId;
      state.workspaceDetail = undefined;
    });
    builder.addCase(loadWorkspaceDetail.fulfilled, (state, action) => {
      if (
        state.workspaceDetailRequest === action.meta.requestId &&
        state.workspaceId === action.meta.arg
      )
        state.workspaceDetail = action.payload;
    });
    builder.addCase(loadWorkspaceDetail.rejected, (state, action) => {
      if (state.workspaceDetailRequest === action.meta.requestId)
        state.workspaceDetail = undefined;
    });
    builder.addCase(loadProjectSummary.pending, (state, action) => {
      state.summaryRequest = action.meta.requestId;
      state.summary = undefined;
    });
    builder.addCase(loadProjectSummary.fulfilled, (state, action) => {
      if (state.summaryRequest === action.meta.requestId)
        state.summary = action.payload;
    });
    builder.addCase(loadProjectSummary.rejected, (state, action) => {
      if (state.summaryRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadWorkspaces.pending, (state, action) => {
      state.workspaceRequest = action.meta.requestId;
      state.workspaceStatus = "loading";
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadWorkspaces.fulfilled, (state, action) => {
      if (state.workspaceRequest !== action.meta.requestId) return;
      state.workspaces = action.payload;
      state.workspaceStatus = "ready";
      state.workspaceListLoaded = true;
      state.loading = false;
    });
    builder.addCase(loadWorkspaces.rejected, (state, action) => {
      if (state.workspaceRequest !== action.meta.requestId) return;
      state.loading = false;
      state.workspaceStatus = action.meta.aborted ? "idle" : "failed";
      state.error = action.error.message;
    });
    builder.addCase(loadWorkspaceProjects.pending, (state, action) => {
      state.pending = action.meta.requestId;
      state.projectListStatus = "loading";
      state.loading = true;
      state.error = undefined;
    });
    builder.addCase(loadWorkspaceProjects.fulfilled, (state, action) => {
      if (state.pending !== action.meta.requestId) return;
      state.projects = action.payload;
      state.projectListStatus = "ready";
      state.loading = false;
    });
    builder.addCase(loadWorkspaceProjects.rejected, (state, action) => {
      if (state.pending !== action.meta.requestId) return;
      state.projectListStatus = action.meta.aborted ? "idle" : "failed";
      state.error = action.error.message;
      state.loading = false;
    });
    builder.addCase(loadProject.pending, (state, action) => {
      state.projectRequest = action.meta.requestId;
      state.projectLoadFailed = false;
      state.error = undefined;
    });
    builder.addCase(loadProject.fulfilled, (state, action) => {
      if (state.projectRequest === action.meta.requestId) {
        state.current = action.payload;
        if (state.workspaceId !== action.payload.workspaceId) {
          state.projects = [];
          state.projectListStatus = "idle";
          state.pending = undefined;
          state.workspaceId = action.payload.workspaceId;
        }
      }
    });
    builder.addCase(loadProject.rejected, (state, action) => {
      if (state.projectRequest !== action.meta.requestId || action.meta.aborted)
        return;
      state.projectLoadFailed = true;
      state.error = action.error.message;
    });
    builder.addCase(loadProjectMembers.pending, (state, action) => {
      state.memberRequest = action.meta.requestId;
      state.error = undefined;
    });
    builder.addCase(loadProjectMembers.fulfilled, (state, action) => {
      if (state.memberRequest === action.meta.requestId)
        state.members = action.payload;
    });
    builder.addCase(loadProjectMembers.rejected, (state, action) => {
      if (state.memberRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadAllClassifications.pending, (state, action) => {
      state.catalogRequest = action.meta.requestId;
    });
    builder.addCase(loadAllClassifications.fulfilled, (state, action) => {
      if (state.catalogRequest !== action.meta.requestId) return;
      for (const group of action.payload) {
        state.classificationKinds[group.kind] = group.items.map(
          (row) => row.id,
        );
        for (const row of group.items)
          state.classificationEntities[row.id] = row;
      }
    });
    builder.addCase(loadAllClassifications.rejected, (state, action) => {
      if (state.catalogRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addCase(loadClassifications.pending, (state, action) => {
      state.classificationRequest = action.meta.requestId;
    });
    builder.addCase(loadClassifications.fulfilled, (state, action) => {
      if (state.classificationRequest === action.meta.requestId) {
        state.classificationIds = action.payload.map((row) => row.id);
        state.classificationKinds[action.meta.arg.kind] =
          state.classificationIds;
        for (const row of action.payload)
          state.classificationEntities[row.id] = row;
      }
    });
    builder.addCase(loadClassifications.rejected, (state, action) => {
      if (state.classificationRequest === action.meta.requestId)
        state.error = action.error.message;
    });
    builder.addMatcher(
      isAnyOf(
        createClassification.pending,
        updateClassification.pending,
        deleteClassification.pending,
        updateProjectSettings.pending,
        updateWorkspaceSettings.pending,
        createStatus.pending,
        updateStatus.pending,
        deleteStatus.pending,
        createWorkspace.pending,
        createProject.pending,
        inviteProjectMember.pending,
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
        createClassification.fulfilled,
        updateClassification.fulfilled,
        deleteClassification.fulfilled,
        updateProjectSettings.fulfilled,
        updateWorkspaceSettings.fulfilled,
        createStatus.fulfilled,
        updateStatus.fulfilled,
        deleteStatus.fulfilled,
        createWorkspace.fulfilled,
        createProject.fulfilled,
        inviteProjectMember.fulfilled,
      ),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.settingsVersion++;
        state.notice = "Saved successfully";
      },
    );
    builder.addMatcher(
      isAnyOf(
        createClassification.rejected,
        updateClassification.rejected,
        deleteClassification.rejected,
        updateProjectSettings.rejected,
        updateWorkspaceSettings.rejected,
        createStatus.rejected,
        updateStatus.rejected,
        deleteStatus.rejected,
        createWorkspace.rejected,
        createProject.rejected,
        inviteProjectMember.rejected,
      ),
      (state, action) => {
        if (state.mutationRequest !== action.meta.requestId) return;
        state.saving = false;
        state.error = action.error.message;
      },
    );
  },
});
export default projectSlice.reducer;
