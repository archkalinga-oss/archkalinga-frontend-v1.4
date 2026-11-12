"use client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useRef, useState } from "react";
import type { AccountEntryMode } from "../interfaces/account-entry";
import { clearAccountFeedback } from "../slices/account-slice";
import {
  requestPasswordReset,
  resendVerification,
  resetPassword,
  signUp,
  verifyEmail,
} from "../thunks/account-thunks";
export function useAccountEntryActions({
  mode,
  email,
  password,
  displayName,
  verificationCode,
}: {
  mode: AccountEntryMode;
  email: string;
  password: string;
  displayName: string;
  verificationCode: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((state) => state.account);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);
  const isSubmittingRef = useRef(false);
  const done = state.completed === mode;
  useEffect(() => {
    dispatch(clearAccountFeedback());
  }, [dispatch, mode]);
  useEffect(() => {
    if (!resendCooldownSeconds) return;
    const timer = window.setTimeout(
      () => setResendCooldownSeconds((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [resendCooldownSeconds]);
  async function submit(submittedCode = verificationCode) {
    if (isSubmittingRef.current || state.saving || done) return;
    if (
      ["verify", "reset-password"].includes(mode) &&
      !/^[0-9]{6}$/.test(submittedCode)
    )
      return;
    isSubmittingRef.current = true;
    try {
      if (mode === "signup")
        await dispatch(signUp({ email, password, displayName })).unwrap();
      else if (mode === "verify")
        await dispatch(verifyEmail({ email, token: submittedCode })).unwrap();
      else if (mode === "forgot-password")
        await dispatch(requestPasswordReset({ email })).unwrap();
      else
        await dispatch(
          resetPassword({ email, token: submittedCode, password }),
        ).unwrap();
    } catch {
      /* Preserve the fields and server feedback for a deliberate retry. */
    } finally {
      isSubmittingRef.current = false;
    }
  }

  async function resendCode() {
    try {
      await dispatch(resendVerification({ email })).unwrap();
      setResendCooldownSeconds(60);
    } catch {
      /* Preserve recovery after a failed request. */
    }
  }
  return { submit, resendCode, resendCooldownSeconds, isCompleted: done };
}
