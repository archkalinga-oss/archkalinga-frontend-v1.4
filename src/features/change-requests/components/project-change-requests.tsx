"use client";
import { PageHeading } from "@/shared/components/page-heading";
import { TaskChangeRequests } from "./task-change-requests";
export function ProjectChangeRequests({ projectId }: { projectId: string }) {
  return (
    <>
      <PageHeading
        title="Change requests"
        description="Review proposals, track responsibility, and follow each decision."
      />
      <TaskChangeRequests projectId={projectId} />
    </>
  );
}
