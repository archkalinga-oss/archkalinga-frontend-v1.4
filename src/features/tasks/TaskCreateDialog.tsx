"use client";
import { useRouter } from "next/navigation";
import { CreateTaskForm } from "./create-task/forms/create-task-form";
import type { TaskBundleInput } from "./api/task-bundle-api";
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
    <CreateTaskForm
      projectId={projectId}
      onClose={onClose}
      parentTaskId={parentTaskId}
      branchFrom={branchFrom}
      initialTitle={initialTitle}
      onCreated={(id) => router.push(`/projects/${projectId}/tasks/${id}`)}
    />
  );
}
