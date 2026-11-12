"use client";
import { checkBackend } from "@/features/health/thunks/health-thunks";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";
import { selectServiceConnectionStatus } from "../selectors/service-status-selectors";
export function ServiceStatus() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectServiceConnectionStatus);
  useEffect(() => {
    const request = dispatch(checkBackend());
    return () => request.abort();
  }, [dispatch]);
  return (
    <section className="my-6 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mt-0 text-base">Service connection</h2>
      <p role="status" className="text-sm">
        {status === "checking"
          ? "Checking connection…"
          : status === "available"
            ? "Service is available."
            : "The service is temporarily unavailable. Try again shortly."}
      </p>
      <Button
        variant="secondary"
        disabled={status === "checking"}
        onClick={() => void dispatch(checkBackend())}
      >
        Check connection
      </Button>
    </section>
  );
}
