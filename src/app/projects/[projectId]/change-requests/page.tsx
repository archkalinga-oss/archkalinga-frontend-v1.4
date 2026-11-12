import { ProjectChangeRequests } from "@/features/change-requests/components/project-change-requests";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectChangeRequests projectId={projectId} />;
}
