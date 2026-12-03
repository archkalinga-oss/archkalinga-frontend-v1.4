"use client";
import { TaskChangeRequests } from "./task-change-requests";
export function ProjectChangeRequests({ projectId }: { projectId: string }) {
  return (
    <>
      <h1>Change requests</h1>
      <TaskChangeRequests projectId={projectId} />
    </>
  );
}
