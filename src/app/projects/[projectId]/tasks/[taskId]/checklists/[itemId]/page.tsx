import { ChecklistDetailPage } from "@/features/tasks/ChecklistDetailPage";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string; taskId: string; itemId: string }>;
}) {
  return <ChecklistDetailPage {...await params} />;
}
