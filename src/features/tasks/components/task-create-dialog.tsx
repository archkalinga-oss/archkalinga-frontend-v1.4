"use client";
import { useRouter } from "next/navigation";
import type { TaskBundleInput } from "../api/task-bundle-api";
import { TaskFormDialog } from "./task-form/task-form-dialog";
export function TaskCreateDialog({
  projectId,
  onClose,
  parentTaskId,
  branchFrom,
  initialTitle,
}: {
  projectId: string;
  onClose: () => void;
  parentTaskId?: string;
  branchFrom?: TaskBundleInput["branchFrom"];
  initialTitle?: string;
}) {
  const router = useRouter();
  return (
    <TaskFormDialog
      projectId={projectId}
      onClose={onClose}
      parentTaskId={parentTaskId}
      branchFrom={branchFrom}
      initialTitle={initialTitle}
      onCreated={(id) => router.push(`/projects/${projectId}/tasks/${id}`)}
    />
  );
}
