import { decodeDisplayText } from "@/shared/lib/normalize-text";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <aside className="auth-story" aria-label="ArchKalinga introduction">
        <Link href="/login" className="auth-brand">
          <span className="auth-brand-mark">AK</span>
          <span>ArchKalinga</span>
        </Link>
        <div className="auth-story-copy">
          <p className="auth-kicker">A considered space for project work</p>
          <h1>
            Good work starts
            <br />
            with a clear plan.
          </h1>
          <p>Bring your people, plans and project decisions together.</p>
        </div>
        <div className="auth-story-lines" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <small>ARCHKALINGA · PROJECT WORKSPACE</small>
      </aside>
      <main className="auth-main">
        <Link href="/login" className="auth-brand auth-mobile-brand">
          <span className="auth-brand-mark">AK</span>
          <span>ArchKalinga</span>
        </Link>
        <div className="auth-panel">{children}</div>
        <p className="auth-footer">People, plans and progress. In one place.</p>
      </main>
    </div>
  );
}

export function AuthHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="auth-heading">
      <p className="auth-eyebrow">Welcome to ArchKalinga</p>
      <h2>{decodeDisplayText(title)}</h2>
      <p>{decodeDisplayText(description)}</p>
    </header>
  );
}
