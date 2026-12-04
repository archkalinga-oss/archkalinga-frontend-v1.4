"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { PasswordInput } from "@/shared/ui/password-input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { reauthenticate } from "../thunks/security-thunks";
import { AuthHeading, AuthLayout } from "./auth-layout";

export function ReauthenticationPage() {
  const search = useSearchParams();
  const destination =
    search.get("section") === "devices"
      ? "/account?section=devices"
      : "/account?section=security";
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.identity);
  const [password, setPassword] = useState("");
  const [verified, setVerified] = useState(false);
  const busy = useRef(false);
  return (
    <AuthLayout>
      <form
        className="auth-form"
        aria-busy={state.saving}
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy.current || state.saving || verified) return;
          busy.current = true;
          try {
            await dispatch(reauthenticate(password)).unwrap();
            setPassword("");
            setVerified(true);
          } catch {
            /* Keep the password and recovery feedback. */
          } finally {
            busy.current = false;
          }
        }}
      >
        <AuthHeading
          title={decodeDisplayText(
            verified ? "Identity verified" : "Verify your identity",
          )}
          description={decodeDisplayText(
            verified
              ? "You can return to your account and continue."
              : "Confirm your current password before continuing an account change.",
          )}
        />
        {!verified && (
          <label>
            Current password
            <PasswordInput
              aria-label="Current password"
              required
              autoComplete="current-password"
              value={password}
              disabled={state.saving}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        )}
        {state.error && (
          <p role="alert" className="auth-error">
            {state.error.replaceAll("_", " ").includes("INVALID CREDENTIALS")
              ? "Your current password isn’t correct. Try again."
              : userMessage(
                  state.error,
                  "We couldn’t verify your password. Check it and try again.",
                )}
          </p>
        )}
        {verified ? (
          <>
            <span className="sr-only" role="status">
              Your identity is verified.
            </span>
            <Button nativeButton={false} render={<Link href={destination} />}>
              Continue to account
            </Button>
          </>
        ) : (
          <>
            <Button type="submit" disabled={state.saving}>
              {state.saving ? "Verifying…" : "Verify password"}
            </Button>
            <div className="auth-links">
              <Link href={destination}>← Back to account</Link>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
