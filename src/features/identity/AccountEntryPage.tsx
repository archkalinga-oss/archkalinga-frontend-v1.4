import { Suspense } from "react";
import { AccountEntryForm } from "./AccountEntryForm";
import { AuthLayout } from "./AuthLayout";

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
