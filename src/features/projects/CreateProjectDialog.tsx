"use client";
import { CreateWorkspaceOrProjectForm } from "./project-list/forms/create-workspace-or-project-form";
export function CreateProjectDialog({
  workspaceId,
  onClose,
  onWorkspaceCreated,
}: {
  workspaceId: string;
  onClose: () => void;
  onWorkspaceCreated?: () => void;
}) {
  return (
    <CreateWorkspaceOrProjectForm
      workspaceId={workspaceId || undefined}
      onClose={onClose}
      onWorkspaceCreated={onWorkspaceCreated}
    />
  );
}
