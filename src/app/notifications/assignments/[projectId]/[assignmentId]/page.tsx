import { AssignmentOfferPage } from "@/features/tasks/components/assignments/assignment-requests";
export default async function Page({
  params,
}: {
  params: Promise<{ projectId: string; assignmentId: string }>;
}) {
  return <AssignmentOfferPage {...await params} />;
}
