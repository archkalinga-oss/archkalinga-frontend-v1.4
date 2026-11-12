"use client";

import { PageHeading } from "@/shared/components/page-heading";
import { useAppSelector } from "@/store/hooks";
import { useRef } from "react";
import { WorkspaceSearch } from "./workspace-search";

export function ProjectSearch() {
  const { workspaceId, current } = useAppSelector((state) => state.projects);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <PageHeading
        title="Search"
        description="Find projects, tasks and people in your workspace."
      />
      <WorkspaceSearch
        key={workspaceId}
        workspaceId={workspaceId}
        initialProject={current}
        inputRef={input}
      />
    </>
  );
}
