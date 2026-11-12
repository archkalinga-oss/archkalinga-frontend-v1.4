import { RequestDetailPage } from "@/features/change-requests/components/request-detail-page";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string; requestId: string }>;
}) {
  return <RequestDetailPage {...await params} />;
}
