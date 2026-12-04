"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { PasswordInput } from "@/shared/ui/password-input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ArrowUpRight, KeyRound, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { clearIdentityFeedback } from "../slices/identity-slice";
import { changePassword, setTwoFactor } from "../thunks/security-thunks";
export function SecuritySettings() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.identity);
  const [action, setAction] = useState<"password" | "two-factor" | null>(null);
  const busy = useRef(false);
  function open(next: typeof action) {
    dispatch(clearIdentityFeedback());
    setAction(next);
  }
  return (
    <div className="account-security-grid">
      <section className="account-card">
        <header className="account-card-heading">
          <span className="account-icon">
            <ShieldCheck size={19} />
          </span>
          <div>
            <h2>Sign-in & protection</h2>
            <p>Choose how you protect access to your account.</p>
          </div>
        </header>
        <div className="account-setting-row">
          <span className="account-setting-symbol">
            <KeyRound size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <h3>Password</h3>
            <p>Use a unique password with at least 12 characters.</p>
          </div>
          <Button variant="secondary" onClick={() => open("password")}>
            Change password
          </Button>
        </div>
        <div className="account-setting-row">
          <span className="account-setting-symbol">
            <ShieldCheck size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <h3>
              Two-factor authentication{" "}
              <span
                className={`account-badge ${state.profile?.twoFactorEnabled ? "is-verified" : ""}`}
              >
                {state.profile?.twoFactorEnabled ? "Enabled" : "Off"}
              </span>
            </h3>
            <p>Add an email verification code when you sign in.</p>
          </div>
          <Button variant="secondary" onClick={() => open("two-factor")}>
            {state.profile?.twoFactorEnabled ? "Manage" : "Enable"}
          </Button>
        </div>
      </section>
      <aside className="account-card account-security-note">
        <ShieldCheck size={25} className="text-emerald-700" />
        <h2>Confirm it’s you</h2>
        <p>Some security changes require a recent password confirmation.</p>
        <Button
          nativeButton={false}
          variant="secondary"
          render={<Link href="/reauth" />}
        >
          Verify identity <ArrowUpRight size={14} />
        </Button>
      </aside>
      <Modal
        open={action !== null}
        onOpenChange={(next) => {
          if (!next && !state.saving) setAction(null);
        }}
        title={decodeDisplayText(
          action === "password"
            ? "Change password"
            : state.profile?.twoFactorEnabled
              ? "Turn off two-factor authentication?"
              : "Enable two-factor authentication",
        )}
        description={decodeDisplayText(
          action === "password"
            ? "After saving, you’ll be signed out on all devices. Sign in again with your new password."
            : state.profile?.twoFactorEnabled
              ? "Future sign-ins will use your password without an email verification code."
              : "You’ll enter your password and a code sent to your email when signing in.",
        )}
      >
        <form
          className="account-modal-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy.current || state.saving) return;
            busy.current = true;
            const form = event.currentTarget;
            try {
              if (action === "password") {
                const data = new FormData(form);
                await dispatch(
                  changePassword({
                    currentPassword: String(data.get("current")),
                    newPassword: String(data.get("next")),
                  }),
                ).unwrap();
              } else
                await dispatch(
                  setTwoFactor(!state.profile?.twoFactorEnabled),
                ).unwrap();
              setAction(null);
            } catch {
              /* Keep the form and recovery link visible. */
            } finally {
              busy.current = false;
            }
          }}
        >
          {action === "password" && (
            <>
              <label>
                Current password
                <PasswordInput
                  required
                  name="current"
                  aria-label="Current password"
                  visibilityLabel="current password"
                  autoComplete="current-password"
                  disabled={state.saving}
                />
              </label>
              <label>
                New password
                <PasswordInput
                  required
                  name="next"
                  aria-label="New password"
                  visibilityLabel="new password"
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  disabled={state.saving}
                />
              </label>
              <p className="text-xs text-slate-500">
                Use at least 12 characters.
              </p>
            </>
          )}
          {state.error && (
            <div role="alert" className="auth-error">
              {state.error.replaceAll("_", " ").includes("INVALID CREDENTIALS")
                ? "Your current password isn’t correct. Try again."
                : userMessage(state.error)}
              {state.error
                .toUpperCase()
                .replaceAll("_", " ")
                .includes("REAUTHENTICATION REQUIRED") && (
                <Link href="/reauth" className="mt-2 block underline">
                  Confirm your password →
                </Link>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={state.saving}
              onClick={() => setAction(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={
                action === "two-factor" && state.profile?.twoFactorEnabled
                  ? "danger"
                  : "primary"
              }
              disabled={state.saving}
            >
              {state.saving
                ? "Saving…"
                : action === "password"
                  ? "Update password"
                  : state.profile?.twoFactorEnabled
                    ? "Turn off two-factor"
                    : "Enable two-factor"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
