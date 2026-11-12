"use client";

import {
  AuthHeading,
  AuthLayout,
} from "@/features/identity/components/auth-layout";
import { signOut } from "@/features/identity/thunks/identity-thunks";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { loadWorkspaces } from "../thunks/project-thunks";
import { CreateWorkspaceOrProjectForm } from "./project-list/create-workspace-or-project-form";

export function WorkspaceGate({
  openingProject,
  onCreated,
}: {
  openingProject: boolean;
  onCreated: () => void;
}) {
  const dispatch = useAppDispatch();
  const { workspaceStatus, workspaceListLoaded, workspaces } = useAppSelector(
    (state) => state.projects,
  );
  const signOutError = useAppSelector((state) => state.identity.error);
  const loading =
    workspaceStatus === "idle" ||
    workspaceStatus === "loading" ||
    openingProject;
  return (
    <AuthLayout>
      <div className="auth-form workspace-onboarding">
        <AuthHeading
          title="Your workspace"
          description="Join your team or create a space for your projects."
        />
        {loading || workspaces.length > 0 ? (
          <p role="status">Loading your workspace…</p>
        ) : null}
        {workspaceStatus === "failed" && (
          <p role="alert">Could not load your workspaces. Please try again.</p>
        )}
        {workspaceListLoaded && !workspaces.length && !openingProject && (
          <>
            <div className="rounded-lg border border-border bg-slate-50 p-4">
              <h2 className="text-base font-semibold">Joining your team?</h2>
              <p className="mt-1 text-sm text-slate-600">
                Use your invitation to join an existing workspace or project.
                You don’t need to create a workspace first.
              </p>
              <Button
                nativeButton={false}
                className="mt-3"
                render={<Link href="/invitations" />}
              >
                Join with invitation
              </Button>
            </div>
            <CreateWorkspaceOrProjectForm
              required
              onClose={() => undefined}
              onWorkspaceCreated={onCreated}
            />
          </>
        )}
        {!openingProject &&
          !workspaces.length &&
          (workspaceListLoaded || workspaceStatus === "failed") && (
            <Button
              variant="secondary"
              disabled={loading}
              onClick={() => void dispatch(loadWorkspaces())}
            >
              {workspaceStatus === "failed"
                ? "Retry loading workspaces"
                : "Refresh workspaces"}
            </Button>
          )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            nativeButton={false}
            variant="secondary"
            render={<Link href="/notifications" />}
          >
            View notifications
          </Button>
          <Button variant="ghost" onClick={() => void dispatch(signOut())}>
            Sign out
          </Button>
        </div>
        {signOutError && (
          <p role="alert">
            {userMessage(
              signOutError,
              "Could not sign you out. Please try again.",
            )}
          </p>
        )}
      </div>
    </AuthLayout>
  );
}
