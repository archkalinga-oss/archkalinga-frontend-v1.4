import { Suspense } from "react";
import { AccountEntryForm } from "./account-entry-form";
import { AuthLayout } from "./auth-layout";

export function AccountEntryPage({
  mode,
}: Parameters<typeof AccountEntryForm>[0]) {
  return (
    <Suspense
      fallback={
        <AuthLayout>
          <p role="status">Opening your account page…</p>
        </AuthLayout>
      }
    >
      <AccountEntryForm mode={mode} />
    </Suspense>
  );
}
