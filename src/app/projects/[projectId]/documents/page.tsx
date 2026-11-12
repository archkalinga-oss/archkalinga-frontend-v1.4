import { ProjectDocuments } from "@/features/documents/components/project-documents";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <ProjectDocuments projectId={projectId} />;
}
