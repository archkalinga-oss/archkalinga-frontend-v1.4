import { Suspense } from "react";
import { AccountPage } from "@/features/identity/AccountPage";
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading your account…</p>}>
      <AccountPage />
    </Suspense>
  );
}
