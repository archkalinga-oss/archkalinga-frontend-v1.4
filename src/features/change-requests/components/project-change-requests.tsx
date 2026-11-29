"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect } from "react";

// Preserve bookmarked project URLs while keeping work inside its task.
export function ProjectChangeRequests({ projectId }: { projectId: string }) {
  const taskId = useSearchParams().get("task");
  const router = useRouter();
  useEffect(() => {
    router.replace(
      taskId
        ? `/projects/${projectId}/tasks/${encodeURIComponent(taskId)}?section=change-requests`
        : `/projects/${projectId}/tasks`,
    );
  }, [projectId, taskId, router]);
  return <p role="status">Opening task workspace…</p>;
}
