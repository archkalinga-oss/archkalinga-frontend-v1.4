import { ChecklistDetailPage } from "@/features/tasks/components/checklist-detail-page";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string; taskId: string; itemId: string }>;
}) {
  return <ChecklistDetailPage {...await params} />;
}
