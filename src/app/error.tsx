"use client";
import { Button } from "@/shared/ui/button";
import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, ArrowLeft } from "lucide-react";
export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="recovery-state" role="status">
      <span className="recovery-icon">
        <RefreshCw size={24} />
      </span>
      <h1>Let’s try that again</h1>
      <p>
        This page couldn’t be opened just now. Your workspace is still here.
      </p>
      <div>
        <Button type="button" className="primary" onClick={reset}>
          <RefreshCw size={15} />
          Try again
        </Button>
        <Link href="/">
          <ArrowLeft size={15} />
          Back to projects
        </Link>
      </div>
    </section>
  );
}
