"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { InputOTP } from "@/shared/ui/input-otp";
import { otpDigits } from "@/shared/ui/input-otp-utils";
import { Button } from "@/shared/ui/button";
import { userMessage } from "@/shared/lib/user-message";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  resendVerification,
  signUp,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "./accountThunks";
import { clearAccountFeedback } from "./accountSlice";
import { AuthLayout, AuthHeading } from "./AuthLayout";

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
export function AccountEntryForm({ mode }: { mode: keyof typeof copy }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.account);
  const search = useSearchParams();
  const [email, setEmail] = useState(search.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [token, setToken] = useState(otpDigits(search.get("token") ?? ""));
  const [cooldown, setCooldown] = useState(0);
  const busy = useRef(false);
  const emailInput = useRef<HTMLInputElement>(null);
  const done = state.completed === mode;
  useEffect(() => {
    dispatch(clearAccountFeedback());
  }, [dispatch, mode]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function submit(nextToken = token) {
    if (busy.current || state.saving || done) return;
    if (
      ["verify", "reset-password"].includes(mode) &&
      !/^[0-9]{6}$/.test(nextToken)
    )
      return;
    busy.current = true;
    try {
      if (mode === "signup")
        await dispatch(signUp({ email, password, displayName: name })).unwrap();
      else if (mode === "verify")
        await dispatch(verifyEmail({ email, token: nextToken })).unwrap();
      else if (mode === "forgot-password")
        await dispatch(requestPasswordReset({ email })).unwrap();
      else
        await dispatch(
          resetPassword({ email, token: nextToken, password }),
        ).unwrap();
    } catch {
      /* Preserve the fields and server feedback for a deliberate retry. */
    } finally {
      busy.current = false;
    }
  }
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
          title={
            done && mode === "verify" ? "Email verified" : copy[mode].title
          }
          description={
            done && mode === "verify"
              ? "Your account is ready. Sign in to get started."
              : copy[mode].description
          }
        />
        {!done && (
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
                value={token}
                onChange={setToken}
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
                    aria-label={
                      mode === "reset-password" ? "New password" : "Password"
                    }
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
            {userMessage(
              state.error,
              "We couldn’t complete that just now. Please try again.",
            )}
          </p>
        )}
        {state.notice && !(done && mode === "verify") && (
          <p role="status" className="auth-notice">
            {state.notice}
          </p>
        )}
        {!done && (
          <Button type="submit" disabled={state.saving}>
            {state.saving
              ? mode === "verify"
                ? "Verifying…"
                : "Please wait…"
              : copy[mode].action}
          </Button>
        )}
        {done && ["signup", "forgot-password"].includes(mode) && (
          <Button
            nativeButton={false}
            render={
              <Link href={`${codeRoute}?email=${encodeURIComponent(email)}`} />
            }
          >
            {mode === "signup" ? "Enter verification code" : "Enter reset code"}
          </Button>
        )}
        {done && ["verify", "reset-password"].includes(mode) && (
          <Button nativeButton={false} render={<Link href="/login" />}>
            Sign in
          </Button>
        )}
        {mode === "verify" && !done && (
          <Button
            variant="ghost"
            type="button"
            disabled={state.saving || !email.trim() || cooldown > 0}
            onClick={async () => {
              if (!emailInput.current?.reportValidity()) return;
              try {
                await dispatch(resendVerification({ email })).unwrap();
                setCooldown(60);
              } catch {
                /* Keep recovery available after a failed request. */
              }
            }}
          >
            {cooldown
              ? `Resend code in ${cooldown}s`
              : "Resend verification code"}
          </Button>
        )}
        <span className="sr-only" role="status">
          {done && mode === "verify"
            ? "Email verified. You can now sign in."
            : state.saving && mode === "verify"
              ? "Verifying your code…"
              : ""}
        </span>
        {!(done && ["verify", "reset-password"].includes(mode)) && (
          <div className="auth-links">
            <Link href="/login">← Back to sign in</Link>
            {mode === "verify" && !done && (
              <Link href="/signup">Use a different email</Link>
            )}
          </div>
        )}
      </form>
    </AuthLayout>
  );
}
