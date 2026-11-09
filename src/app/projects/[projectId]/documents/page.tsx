import { ProjectDocuments } from "@/features/documents/ProjectDocuments";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectDocuments projectId={projectId} />;
}
