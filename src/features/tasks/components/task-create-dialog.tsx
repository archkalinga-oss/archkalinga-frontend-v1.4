"use client";
import { useRouter } from "next/navigation";
import type { TaskBundleInput } from "../api/task-bundle-api";
import { TaskFormDialog } from "./task-form/task-form-dialog";
export function TaskCreateDialog({
  projectId,
  onClose,
  branchFrom,
  initialTitle,
}: {
  projectId: string;
  onClose: () => void;
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
}) {
  const router = useRouter();
  return (
    <TaskFormDialog
      projectId={projectId}
      onClose={onClose}
      branchFrom={branchFrom}
      initialTitle={initialTitle}
      onCreated={(id) => router.push(`/projects/${projectId}/tasks/${id}`)}
    />
  );
}
