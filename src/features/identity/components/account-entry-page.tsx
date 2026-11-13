import { Suspense } from "react";
import type { AccountEntryMode } from "../interfaces/account-entry";
import { AccountEntryForm } from "./account-entry-form";
import { AuthLayout } from "./auth-layout";

export function AccountEntryPage({ mode }: { mode: AccountEntryMode }) {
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
