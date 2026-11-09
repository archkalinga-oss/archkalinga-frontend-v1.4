import { RequestDetailPage } from "@/features/change-requests/RequestDetailPage";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string; requestId: string }>;
}) {
  return <RequestDetailPage {...await params} />;
}
