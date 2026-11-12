import { LiveEvents } from "@/features/collaboration/components/live-events";
import { ApplicationShell } from "@/features/projects/components/application-shell";
import { StoreProvider } from "@/store/StoreProvider";
import type { Metadata } from "next";
import { Suspense } from "react";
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
