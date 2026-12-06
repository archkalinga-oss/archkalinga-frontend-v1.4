"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { InputOTP } from "@/shared/ui/input-otp";
import { otpDigits } from "@/shared/ui/input-otp-utils";
import { PasswordInput } from "@/shared/ui/password-input";
import { useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useAccountEntryActions } from "../hooks/use-account-entry-actions";
import type { AccountEntryMode } from "../interfaces/account-entry";
import { AuthHeading, AuthLayout } from "./auth-layout";

const copy = {
  signup: {
    title: "Create your account",
    description: "A shared place for your projects and the people behind them.",
    action: "Create account",
  },
  verify: {
    title: "Check your email",
    description:
      "Enter the six-digit code we sent to verify your email address.",
    action: "Verify email",
  },
  "forgot-password": {
    title: "Forgot your password?",
    description: "Enter your email and we’ll send you a code to reset it.",
    action: "Send reset code",
  },
  "reset-password": {
    title: "Choose a new password",
    description: "Use the code in your reset email and choose a new password.",
    action: "Update password",
  },
};
export function AccountEntryForm({ mode }: { mode: AccountEntryMode }) {
  const search = useSearchParams();
  const initialEmail = search.get("email") ?? "";
  const initialCode = otpDigits(search.get("token") ?? "");
  return (
    <AccountEntrySession
      key={JSON.stringify([mode, initialEmail, initialCode])}
      mode={mode}
      initialEmail={initialEmail}
      initialCode={initialCode}
    />
  );
}
function AccountEntrySession({
  mode,
  initialEmail,
  initialCode,
}: {
  mode: AccountEntryMode;
  initialEmail: string;
  initialCode: string;
}) {
  const state = useAppSelector((s) => s.account);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [verificationCode, setVerificationCode] = useState(initialCode);
  const emailInput = useRef<HTMLInputElement>(null);
  const { submit, resendCode, resendCooldownSeconds, isCompleted } =
    useAccountEntryActions({
      mode,
      email,
      password,
      displayName: name,
      verificationCode,
    });
  const codeRoute =
    mode === "signup" ? "/auth/verify-email" : "/auth/reset-password";
  return (
    <AuthLayout>
      <form
        className="auth-form"
        aria-busy={state.saving}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <AuthHeading
          title={decodeDisplayText(
            isCompleted && mode === "verify"
              ? "Email verified"
              : copy[mode].title,
          )}
          description={decodeDisplayText(
            isCompleted && mode === "verify"
              ? "Your account is ready. Sign in to get started."
              : copy[mode].description,
          )}
        />
        {!isCompleted && (
          <>
            {mode === "signup" && (
              <label>
                Your name
                <Input
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your full name"
                  disabled={state.saving}
                />
              </label>
            )}
            <label>
              Email address
              <Input
                ref={emailInput}
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                disabled={state.saving}
              />
            </label>
            {["verify", "reset-password"].includes(mode) && (
              <InputOTP
                value={verificationCode}
                onChange={setVerificationCode}
                disabled={state.saving}
                invalid={!!state.error}
                onComplete={
                  mode === "verify"
                    ? (next) => {
                        if (emailInput.current?.validity.valid && email.trim())
                          void submit(next);
                      }
                    : undefined
                }
                hint={
                  mode === "verify"
                    ? "Paste your code or enter all six digits. We’ll verify it automatically."
                    : "Paste the six-digit code from your reset email."
                }
              />
            )}
            {["signup", "reset-password"].includes(mode) && (
              <>
                <label>
                  {mode === "reset-password" ? "New password" : "Password"}
                  <PasswordInput
                    aria-label={decodeDisplayText(
                      mode === "reset-password" ? "New password" : "Password",
                    )}
                    required
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={state.saving}
                  />
                </label>
                <p className="auth-hint">Use at least 12 characters.</p>
              </>
            )}
          </>
        )}
        {state.error && (
          <p role="alert" className="auth-error">
            {userMessage(state.error, state.error)}
          </p>
        )}
        {state.notice && !(isCompleted && mode === "verify") && (
          <p role="status" className="auth-notice">
            {normalizeText(state.notice)}
          </p>
        )}
        {!isCompleted && (
          <Button type="submit" disabled={state.saving}>
            {decodeDisplayText(
              state.saving
                ? mode === "verify"
                  ? "Verifying…"
                  : "Please wait…"
                : copy[mode].action,
            )}
          </Button>
        )}
        {isCompleted && ["signup", "forgot-password"].includes(mode) && (
          <Button
            nativeButton={false}
            render={
              <Link href={`${codeRoute}?email=${encodeURIComponent(email)}`} />
            }
          >
            {mode === "signup" ? "Enter verification code" : "Enter reset code"}
          </Button>
        )}
        {isCompleted && ["verify", "reset-password"].includes(mode) && (
          <Button nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
        )}
        {mode === "verify" && !isCompleted && (
          <Button
            variant="ghost"
            type="button"
            disabled={
              state.saving || !email.trim() || resendCooldownSeconds > 0
            }
            onClick={async () => {
              if (!emailInput.current?.reportValidity()) return;
              await resendCode();
            }}
          >
            {decodeDisplayText(
              resendCooldownSeconds
                ? `Resend code in ${resendCooldownSeconds}s`
                : "Resend verification code",
            )}
          </Button>
        )}
        <span className="sr-only" role="status">
          {isCompleted && mode === "verify"
            ? "Email verified. You can now sign in."
            : state.saving && mode === "verify"
              ? "Verifying your code…"
              : ""}
        </span>
        {!(isCompleted && ["verify", "reset-password"].includes(mode)) && (
          <div className="auth-links">
            <Link href="/login">← Back to sign in</Link>
            {mode === "verify" && !isCompleted && (
              <Link href="/signup">Use a different email</Link>
            )}
          </div>
        )}
      </form>
    </AuthLayout>
  );
}
