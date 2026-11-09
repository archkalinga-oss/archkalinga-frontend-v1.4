import { ProjectSettings } from "@/features/projects/ProjectSettings";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return <ProjectSettings {...await params} />;
}
