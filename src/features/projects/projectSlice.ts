import { clearAuthorizedViews } from "@/store/events";
import { createSlice, isAnyOf } from "@reduxjs/toolkit";
import type { components } from "@/shared/api/schema";
import { changeWorkspace, changeProject, clearUserData } from "@/store/events";
import {
  loadProject,
  loadProjectSummary,
  loadWorkspaces,
  loadWorkspaceProjects,
  createWorkspace,
  createProject,
  loadProjectMembers,
  inviteProjectMember,
} from "./projectThunks";
import {
  loadClassifications,
  loadAllClassifications,
  createClassification,
  updateClassification,
  deleteClassification,
  updateProjectSettings,
  updateWorkspaceSettings,
  createStatus,
  updateStatus,
  deleteStatus,
} from "./projectSettingsThunks";
type State = {
  summary?: { total: number; projectPercent?: number };
  summaryRequest?: string;
  settingsVersion: number;
  classificationRequest?: string;
  classificationEntities: Record<
    string,
    components["schemas"]["ConfigurationController_list"][number]
  >;
  classificationIds: string[];
  classificationKinds: Partial<
    Record<import("./projectSettingsThunks").ClassificationKind, string[]>
  >;
  catalogRequest?: string;
  members: components["schemas"]["ProjectsController_members"];
  memberRequest?: string;
  saving: boolean;
  mutationRequest?: string;
  notice?: string;
  workspaces: components["schemas"]["WorkspacesController_list"];
  projects: components["schemas"]["ProjectsController_list"];
  current?: components["schemas"]["ProjectsController_detail"];
  workspaceId: string;
  projectId: string;
  pending?: string;
  projectRequest?: string;
  workspaceRequest?: string;
  workspaceStatus: "idle" | "loading" | "ready" | "failed";
  workspaceListLoaded: boolean;
  projectListStatus: "idle" | "loading" | "ready" | "failed";
  projectLoadFailed?: boolean;
  loading: boolean;
  error?: string;
};
const initialState: State = {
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
  extraReducers: (b) => {
    b.addCase(clearAuthorizedViews, (s) => {
      s.current = undefined;
      s.summary = undefined;
      s.members = [];
      s.classificationIds = [];
      s.classificationEntities = {};
      s.classificationKinds = {};
      s.settingsVersion++;
    });
    b.addCase(clearUserData, () => initialState);
    b.addCase(changeWorkspace, (s, a) => {
      s.loading = false;
      s.members = [];
      s.memberRequest = undefined;
      s.saving = false;
      s.mutationRequest = undefined;
      s.workspaceId = a.payload;
      s.projects = [];
      s.projectListStatus = "idle";
      s.current = undefined;
      s.summary = undefined;
      s.projectId = "";
      s.pending = undefined;
      s.projectRequest = undefined;
      s.projectLoadFailed = false;
      s.error = undefined;
    });
    b.addCase(changeProject, (s, a) => {
      s.projectId = a.payload;
      s.classificationIds = [];
      s.classificationEntities = {};
      s.classificationKinds = {};
      s.catalogRequest = undefined;
      s.current = undefined;
      s.members = [];
      s.memberRequest = undefined;
      s.mutationRequest = undefined;
      s.saving = false;
      s.projectRequest = undefined;
      s.projectLoadFailed = false;
    });
    b.addCase(loadProjectSummary.pending, (s, a) => {
      s.summaryRequest = a.meta.requestId;
      s.summary = undefined;
    });
    b.addCase(loadProjectSummary.fulfilled, (s, a) => {
      if (s.summaryRequest === a.meta.requestId) s.summary = a.payload;
    });
    b.addCase(loadProjectSummary.rejected, (s, a) => {
      if (s.summaryRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadWorkspaces.pending, (s, a) => {
      s.workspaceRequest = a.meta.requestId;
      s.workspaceStatus = "loading";
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadWorkspaces.fulfilled, (s, a) => {
      if (s.workspaceRequest !== a.meta.requestId) return;
      s.workspaces = a.payload;
      s.workspaceStatus = "ready";
      s.workspaceListLoaded = true;
      s.loading = false;
    });
    b.addCase(loadWorkspaces.rejected, (s, a) => {
      if (s.workspaceRequest !== a.meta.requestId) return;
      s.loading = false;
      s.workspaceStatus = a.meta.aborted ? "idle" : "failed";
      s.error = a.error.message;
    });
    b.addCase(loadWorkspaceProjects.pending, (s, a) => {
      s.pending = a.meta.requestId;
      s.projectListStatus = "loading";
      s.loading = true;
      s.error = undefined;
    });
    b.addCase(loadWorkspaceProjects.fulfilled, (s, a) => {
      if (s.pending !== a.meta.requestId) return;
      s.projects = a.payload;
      s.projectListStatus = "ready";
      s.loading = false;
    });
    b.addCase(loadWorkspaceProjects.rejected, (s, a) => {
      if (s.pending !== a.meta.requestId) return;
      s.projectListStatus = a.meta.aborted ? "idle" : "failed";
      s.error = a.error.message;
      s.loading = false;
    });
    b.addCase(loadProject.pending, (s, a) => {
      s.projectRequest = a.meta.requestId;
      s.projectLoadFailed = false;
      s.error = undefined;
    });
    b.addCase(loadProject.fulfilled, (s, a) => {
      if (s.projectRequest === a.meta.requestId) {
        s.current = a.payload;
        if (s.workspaceId !== a.payload.workspaceId) {
          s.projects = [];
          s.projectListStatus = "idle";
          s.pending = undefined;
          s.workspaceId = a.payload.workspaceId;
        }
      }
    });
    b.addCase(loadProject.rejected, (s, a) => {
      if (s.projectRequest !== a.meta.requestId || a.meta.aborted) return;
      s.projectLoadFailed = true;
      s.error = a.error.message;
    });
    b.addCase(loadProjectMembers.pending, (s, a) => {
      s.memberRequest = a.meta.requestId;
      s.error = undefined;
    });
    b.addCase(loadProjectMembers.fulfilled, (s, a) => {
      if (s.memberRequest === a.meta.requestId) s.members = a.payload;
    });
    b.addCase(loadProjectMembers.rejected, (s, a) => {
      if (s.memberRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadAllClassifications.pending, (s, a) => {
      s.catalogRequest = a.meta.requestId;
    });
    b.addCase(loadAllClassifications.fulfilled, (s, a) => {
      if (s.catalogRequest !== a.meta.requestId) return;
      for (const group of a.payload) {
        s.classificationKinds[group.kind] = group.items.map((row) => row.id);
        for (const row of group.items) s.classificationEntities[row.id] = row;
      }
    });
    b.addCase(loadAllClassifications.rejected, (s, a) => {
      if (s.catalogRequest === a.meta.requestId) s.error = a.error.message;
    });
    b.addCase(loadClassifications.pending, (s, a) => {
      s.classificationRequest = a.meta.requestId;
    });
    b.addCase(loadClassifications.fulfilled, (s, a) => {
      if (s.classificationRequest === a.meta.requestId) {
        s.classificationIds = a.payload.map((row) => row.id);
        s.classificationKinds[a.meta.arg.kind] = s.classificationIds;
        for (const row of a.payload) s.classificationEntities[row.id] = row;
      }
    });
    b.addCase(loadClassifications.rejected, (s, a) => {
      if (s.classificationRequest === a.meta.requestId)
        s.error = a.error.message;
    });
    b.addMatcher(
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
      (s, a) => {
        s.mutationRequest = a.meta.requestId;
        s.saving = true;
        s.error = undefined;
        s.notice = undefined;
      },
    );
    b.addMatcher(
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
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.settingsVersion++;
        s.notice = "Saved successfully";
      },
    );
    b.addMatcher(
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
      (s, a) => {
        if (s.mutationRequest !== a.meta.requestId) return;
        s.saving = false;
        s.error = a.error.message;
      },
    );
  },
});
export default projectSlice.reducer;
