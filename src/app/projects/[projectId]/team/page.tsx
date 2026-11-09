import { AccessPage } from "@/features/access/AccessPage";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <AccessPage scope={{ kind: "project", id: projectId }} />;
}
