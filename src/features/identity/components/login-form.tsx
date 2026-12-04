"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { InputOTP } from "@/shared/ui/input-otp";
import { PasswordInput } from "@/shared/ui/password-input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useRef, useState } from "react";
import { signIn, validateOtp } from "../thunks/identity-thunks";
import { deviceName } from "../utils/device-name";
import { AuthHeading, AuthLayout } from "./auth-layout";

export function LoginForm() {
  const dispatch = useAppDispatch();
  const session = useAppSelector((s) => s.identity);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const busy = useRef(false);
  const loading = session.status === "loading";
  async function submit(nextCode = code) {
    if (busy.current || loading) return;
    if (session.challengeToken && !/^[0-9]{6}$/.test(nextCode)) return;
    busy.current = true;
    try {
      if (session.challengeToken)
        await dispatch(
          validateOtp({
            challengeToken: session.challengeToken,
            code: nextCode,
          }),
        ).unwrap();
      else
        await dispatch(
          signIn({
            email,
            password,
            deviceName: deviceName(navigator.userAgent),
          }),
        ).unwrap();
    } catch {
      /* Feedback remains with the form. */
    } finally {
      busy.current = false;
    }
  }
  return (
    <AuthLayout>
      <form
        className="auth-form"
        aria-busy={loading}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <AuthHeading
          title={decodeDisplayText(
            session.challengeToken ? "Check your email" : "Welcome back",
          )}
          description={decodeDisplayText(
            session.challengeToken
              ? "Enter the six-digit sign-in code sent to your email."
              : "Sign in to continue to your workspace.",
          )}
        />
        {session.challengeToken ? (
          <InputOTP
            value={code}
            onChange={setCode}
            onComplete={(next) => void submit(next)}
            disabled={loading}
            invalid={!!session.error}
            hint="Paste your code or enter all six digits. We’ll verify it automatically."
          />
        ) : (
          <>
            <label>
              Email address
              <Input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                disabled={loading}
              />
            </label>
            <label>
              Password
              <PasswordInput
                aria-label="Password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={loading}
              />
            </label>
          </>
        )}
        {session.error && (
          <p role="alert" className="auth-error">
            {userMessage(
              session.error,
              "We couldn’t sign you in. Check your details and try again.",
            )}
          </p>
        )}
        {session.notice && (
          <p role="status" className="auth-notice">
            {normalizeText(session.notice)}
          </p>
        )}
        <Button type="submit" disabled={loading}>
          {loading
            ? session.challengeToken
              ? "Verifying…"
              : "Signing in…"
            : session.challengeToken
              ? "Verify and continue"
              : "Sign in"}
        </Button>
        {!session.challengeToken && (
          <>
            <div className="auth-links">
              <Link href="/signup">Create account</Link>
              <Link href="/forgot-password">Forgot password?</Link>
            </div>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
