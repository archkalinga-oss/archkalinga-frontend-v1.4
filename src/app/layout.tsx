import { Suspense } from "react";
import { LiveEvents } from "@/features/collaboration/LiveEvents";
import type { Metadata } from "next";
import { StoreProvider } from "@/store/StoreProvider";
import { ApplicationShell } from "@/features/projects/ApplicationShell";
import "./globals.css";
export const metadata: Metadata = {
  title: "ArchKalinga",
  description: "A considered space for project work.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Suspense fallback={null}>
            <LiveEvents />
          </Suspense>
          <ApplicationShell>{children}</ApplicationShell>
        </StoreProvider>
      </body>
    </html>
  );
}
