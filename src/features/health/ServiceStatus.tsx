"use client";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { checkBackend } from "./healthSlice";
export function ServiceStatus() {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.health);
  useEffect(() => {
    const request = dispatch(checkBackend());
    return () => request.abort();
  }, [dispatch]);
  return (
    <section className="my-6 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mt-0 text-base">Service connection</h2>
      <p role="status" className="text-sm">
        {state.loading
          ? "Checking connection…"
          : state.available
            ? "Service is available."
            : "The service is temporarily unavailable. Try again shortly."}
      </p>
      <Button
        variant="secondary"
        disabled={state.loading}
        onClick={() => void dispatch(checkBackend())}
      >
        Check connection
      </Button>
    </section>
  );
}
