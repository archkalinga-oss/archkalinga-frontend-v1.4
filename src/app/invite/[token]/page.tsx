import { InvitationDecision } from "@/features/access/components/invitation-decision";
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InvitationDecision initialToken={token} />;
}
