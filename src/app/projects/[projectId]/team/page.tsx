import { AccessPage } from "@/features/access/components/access-page";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  return <AccessPage scope={{ kind: "project", id: projectId }} />;
}
