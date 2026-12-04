"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { displayDateTime } from "@/shared/lib/display-format";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Check, LogOut, Monitor, RefreshCw, Smartphone } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clearIdentityFeedback } from "../slices/identity-slice";
import { loadSessions, revokeSession } from "../thunks/identity-thunks";
import { signOutAll } from "../thunks/security-thunks";
export function AccountDevices({ active }: { active: boolean }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.identity);
  const [selected, setSelected] = useState<string | null>(null);
  const busy = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const request = dispatch(loadSessions());
    return () => request.abort();
  }, [dispatch, active]);
  const sessions = state.sessions ?? [];
  const connected = sessions
    .filter(
      (session) =>
        !session.revokedAt && new Date(session.expiresAt).getTime() > now,
    )
    .toSorted((a, b) => Number(b.current) - Number(a.current));
  const ended = sessions.filter(
    (session) =>
      session.revokedAt || new Date(session.expiresAt).getTime() <= now,
  );
  const chosen = sessions.find((session) => session.id === selected);
  function confirm(id: string) {
    dispatch(clearIdentityFeedback());
    setSelected(id);
  }
  return (
    <div className="grid gap-5">
      <section className="account-card">
        <header className="account-card-heading">
          <span className="account-icon">
            <Monitor size={19} />
          </span>
          <div className="flex-1">
            <h2>Connected devices</h2>
            <p>See where you’re signed in and manage access.</p>
          </div>
          <Button
            variant="ghost"
            aria-label="Refresh devices"
            disabled={state.sessionsLoading}
            onClick={() => void dispatch(loadSessions())}
          >
            <RefreshCw size={15} />
          </Button>
        </header>
        {state.sessionsLoading && (
          <p role="status" className="account-inline-status">
            Loading your devices…
          </p>
        )}
        {state.sessionsError && (
          <div role="alert" className="auth-error">
            {userMessage(
              state.sessionsError,
              "Your devices couldn’t load. Try refreshing the list.",
            )}{" "}
            <Button
              variant="ghost"
              onClick={() => void dispatch(loadSessions())}
            >
              Try again
            </Button>
          </div>
        )}
        <div className="account-device-list">
          {connected.map((session) => {
            const DeviceIcon = /mobile|iphone|android|ipad/i.test(
              session.deviceName ?? "",
            )
              ? Smartphone
              : Monitor;
            return (
              <article key={session.id} className="account-device-row">
                <span className="account-device-icon">
                  <DeviceIcon size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3>
                    {decodeDisplayText(session.deviceName || "Web session")}{" "}
                    {session.current && (
                      <span className="account-badge is-verified">
                        This device
                      </span>
                    )}
                  </h3>
                  <p>Signed in {displayDateTime(session.createdAt)}</p>
                  <p>Expires {displayDateTime(session.expiresAt)}</p>
                </div>
                {session.current ? (
                  <span className="account-current-device">
                    <Check size={14} /> Current
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    disabled={!!state.revokingSessionId}
                    aria-label={decodeDisplayText(
                      `Sign out device: ${session.deviceName || "Web session"}`,
                    )}
                    onClick={() => confirm(session.id)}
                  >
                    {state.revokingSessionId === session.id
                      ? "Signing out…"
                      : "Sign out"}
                  </Button>
                )}
              </article>
            );
          })}
        </div>
        {!state.sessionsLoading &&
          !state.sessionsError &&
          state.sessions &&
          connected.length === 0 && (
            <p className="account-inline-status">
              No active devices were returned. Refresh to check again.
            </p>
          )}
        {ended.length > 0 && (
          <Collapsible className="account-ended-devices">
            <CollapsibleTrigger className="text-xs font-medium text-slate-600">
              Previous sessions ({ended.length})
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-3 grid gap-3">
                {ended.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-wrap justify-between gap-2 text-xs text-slate-500"
                  >
                    <span>
                      {decodeDisplayText(session.deviceName || "Web session")} ·{" "}
                      {displayDateTime(session.createdAt)}
                    </span>
                    <span>{session.revokedAt ? "Signed out" : "Expired"}</span>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </section>
      <section className="account-signout-card">
        <span className="account-setting-symbol">
          <LogOut size={19} />
        </span>
        <div className="flex-1">
          <h2>Sign out everywhere</h2>
          <p>End all sessions, including the device you’re using now.</p>
        </div>
        <Button variant="secondary" onClick={() => confirm("all")}>
          Sign out all devices
        </Button>
      </section>
      <Modal
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !state.saving && !state.revokingSessionId)
            setSelected(null);
        }}
        title={decodeDisplayText(
          selected === "all"
            ? "Sign out all devices?"
            : "Sign out this device?",
        )}
        description={decodeDisplayText(
          selected === "all"
            ? "You’ll be signed out here too. Sign in again to continue working."
            : `End the ${chosen?.deviceName || "selected"} session. Your current device will stay signed in.`,
        )}
      >
        <div className="account-modal-form">
          {state.error && (
            <div role="alert" className="auth-error">
              {userMessage(state.error)}
              {state.error
                .toUpperCase()
                .replaceAll("_", " ")
                .includes("REAUTHENTICATION REQUIRED") && (
                <Link
                  href="/reauth?section=devices"
                  className="mt-2 block underline"
                >
                  Confirm your password →
                </Link>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="ghost"
              disabled={state.saving || !!state.revokingSessionId}
              onClick={() => setSelected(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={state.saving || !!state.revokingSessionId}
              onClick={async () => {
                if (busy.current || !selected) return;
                busy.current = true;
                try {
                  if (selected === "all") await dispatch(signOutAll()).unwrap();
                  else {
                    await dispatch(revokeSession(selected)).unwrap();
                    setSelected(null);
                    void dispatch(loadSessions());
                  }
                } catch {
                  /* Keep recovery in the confirmation dialog. */
                } finally {
                  busy.current = false;
                }
              }}
            >
              {state.saving || state.revokingSessionId
                ? "Signing out…"
                : selected === "all"
                  ? "Sign out everywhere"
                  : "Sign out device"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
