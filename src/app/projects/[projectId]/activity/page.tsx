import { ProjectActivity } from "@/features/collaboration/components/project-activity";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return <ProjectActivity {...await params} />;
}
