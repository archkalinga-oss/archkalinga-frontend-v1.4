import { ProjectChangeRequests } from "@/features/change-requests/ProjectChangeRequests";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectChangeRequests projectId={projectId} />;
}
