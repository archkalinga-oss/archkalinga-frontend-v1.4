"use client";
import { restoreSession } from "@/features/identity/thunks/identity-thunks";
import {
  loadProject,
  loadWorkspaceProjects,
  loadWorkspaces,
  loadWorkspaceDetail,
} from "@/features/projects/thunks/project-thunks";
import { changeProject, changeWorkspace } from "@/store/events";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function useApplicationBootstrap() {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const router = useRouter();
  const session = useAppSelector((s) => s.identity);
  const profileId = session.profile?.id;
  const accessVersion = useAppSelector((s) => s.access.version);
  const projects = useAppSelector((s) => s.projects);
  const projectId = /^\/projects\/([^/]+)/.exec(pathname)?.[1];
  // Restore identity before loading user-specific workspaces and projects.
  useEffect(() => {
    if (session.status === "idle") void dispatch(restoreSession());
  }, [dispatch, session.status]);
  useEffect(() => {
    if (profileId) {
      const request = dispatch(loadWorkspaces());
      return () => request.abort();
    }
  }, [dispatch, profileId]);
  useEffect(() => {
    if (projects.workspaceId) {
      const request = dispatch(loadWorkspaceProjects(projects.workspaceId));
      return () => request.abort();
    }
  }, [dispatch, projects.workspaceId]);
  useEffect(() => {
    if (projectId && profileId) {
      dispatch(changeProject(projectId));
      const request = dispatch(loadProject(projectId));
      return () => request.abort();
    }
  }, [dispatch, projectId, profileId]);
  useEffect(() => {
    if (!profileId || !projects.workspaceId) return;
    const request = dispatch(loadWorkspaceDetail(projects.workspaceId));
    return () => request.abort();
  }, [
    dispatch,
    profileId,
    projects.workspaceId,
    projects.settingsVersion,
    accessVersion,
  ]);
  // A route-selected project takes precedence over automatically choosing a workspace.
  const openingProject = Boolean(projectId && !projects.projectLoadFailed);
  const firstWorkspaceId = projects.workspaces[0]?.workspace.id;
  useEffect(() => {
    if (
      projects.workspaceId ||
      openingProject ||
      projects.workspaceStatus !== "ready" ||
      !firstWorkspaceId
    )
      return;
    dispatch(changeWorkspace(firstWorkspaceId));
    if (projectId) router.replace("/");
  }, [
    dispatch,
    firstWorkspaceId,
    openingProject,
    projectId,
    projects.workspaceId,
    projects.workspaceStatus,
    router,
  ]);
  useEffect(() => {
    if (
      profileId &&
      projects.workspaceId &&
      ["/login", "/workspace-select", "/auth/otp"].includes(pathname)
    )
      router.replace("/");
  }, [pathname, profileId, projects.workspaceId, router]);
  return {
    session,
    projects,
    projectId,
    openingProject,
  };
}
