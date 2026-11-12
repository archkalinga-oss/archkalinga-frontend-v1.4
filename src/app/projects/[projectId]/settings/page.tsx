import { ProjectSettings } from "@/features/projects/components/project-settings";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return <ProjectSettings {...await params} />;
}
