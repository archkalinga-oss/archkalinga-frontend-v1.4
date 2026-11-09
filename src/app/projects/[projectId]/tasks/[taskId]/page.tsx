import { TaskDetailPage } from "@/features/tasks/TaskDetailPage";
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
