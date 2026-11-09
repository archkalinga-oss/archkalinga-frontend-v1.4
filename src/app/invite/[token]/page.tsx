import { InvitationDecision } from "@/features/access/InvitationDecision";
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InvitationDecision initialToken={token} />;
}
