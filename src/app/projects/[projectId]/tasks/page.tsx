import { TaskWorkspace } from "@/features/tasks/components/task-workspace";
import { Suspense } from "react";
export default async function Page({
  params,
}: {
  params: Promise<{
    projectId: string;
  }>;
}) {
  const { projectId } = await params;
  return (
    <Suspense fallback={<p>Loading tasks…</p>}>
      <TaskWorkspace projectId={projectId} />
    </Suspense>
  );
}
