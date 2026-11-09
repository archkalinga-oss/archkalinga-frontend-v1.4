import { ProjectActivity } from "@/features/collaboration/ProjectActivity";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return <ProjectActivity {...await params} />;
}
