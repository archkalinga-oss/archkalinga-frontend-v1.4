"use client";
import { CreateWorkspaceOrProjectForm } from "./project-list/create-workspace-or-project-form";
type CreationTarget =
  | { kind: "workspace" }
  | { kind: "project"; workspaceId: string };
export function WorkspaceOrProjectCreationDialog({
  target,
  onClose,
  onWorkspaceCreated,
}: {
  target: CreationTarget;
  onClose: () => void;
  onWorkspaceCreated?: () => void;
}) {
  return (
    <CreateWorkspaceOrProjectForm
      key={
        target.kind === "workspace"
          ? "workspace"
          : `project:${target.workspaceId}`
      }
      workspaceId={target.kind === "project" ? target.workspaceId : undefined}
      onClose={onClose}
      onWorkspaceCreated={onWorkspaceCreated}
    />
  );
}
