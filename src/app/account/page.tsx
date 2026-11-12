import { AccountPage } from "@/features/identity/components/account-page";
import { Suspense } from "react";
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading your account…</p>}>
      <AccountPage />
    </Suspense>
  );
}
