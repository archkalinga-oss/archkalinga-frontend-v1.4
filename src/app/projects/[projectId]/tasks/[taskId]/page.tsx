import { TaskDetailPage } from "@/features/tasks/components/task-detail-page";
export default async function Page({
  params,
}: {
  params: Promise<{
    projectId: string;
    taskId: string;
  }>;
}) {
  return <TaskDetailPage {...await params} />;
}
