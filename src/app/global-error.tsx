"use client";
import { Button } from "@/shared/ui/button";
import { useEffect } from "react";
export default function GlobalError({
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
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily: "system-ui, sans-serif",
          background: "#f7f8fa",
          color: "#344932",
        }}
      >
        <main
          style={{
            minHeight: "100dvh",
            display: "grid",
            placeContent: "center",
            textAlign: "center",
            padding: 24,
          }}
        >
          <h1 style={{ fontSize: 26 }}>A fresh start should help</h1>
          <p style={{ color: "#68756e", lineHeight: 1.7 }}>
            We couldn’t open your workspace just now. Please try again.
          </p>
          <Button
            type="button"
            onClick={reset}
            style={{
              justifySelf: "center",
              padding: "12px 20px",
              border: 0,
              borderRadius: 8,
              background: "#38634e",
              color: "white",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
