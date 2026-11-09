"use client";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ClipboardList, FolderOpen, Users } from "lucide-react";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadTask } from "../taskThunks";
import { stageLabel } from "@/shared/lib/display-format";
export function StageBadge({
  stage,
  delegated = false,
}: {
  stage?: string | null;
  delegated?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${delegated ? "bg-violet-50 text-violet-700" : stage === "DONE" ? "bg-emerald-50 text-emerald-700" : stage === "IN_REVIEW" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700"}`}
    >
      {delegated
        ? "Delegated to child task"
        : stage === "TODO"
          ? "To do"
          : stageLabel(stage)}
    </span>
  );
}
export function DetailTabs({
  tabs,
  value,
  onChange,
  counts = {},
  labels = {},
}: {
  counts?: Record<string, string | number | undefined>;
  labels?: Record<string, string>;
  tabs: readonly string[];
  value: string;
  onChange: (tab: string) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Detail sections"
      className="work-detail-tabs mb-5 grid grid-cols-3 gap-1 border-b border-slate-200 sm:mb-6 sm:flex sm:gap-5"
    >
      {tabs.map((tab) => {
        const Icon =
          tab === "Task Information"
            ? ClipboardList
            : tab === "Task Resources"
              ? FolderOpen
              : Users;
        return (
          <Button
            variant="unstyled"
            key={tab}
            type="button"
            role="tab"
            aria-label={labels[tab] ?? tab}
            aria-selected={value === tab}
            onClick={() => onChange(tab)}
            className={`flex min-h-12 min-w-0 flex-col gap-1 rounded-t-md rounded-b-none border-0 border-b-2 px-0.5 py-2 text-center text-[11px] leading-tight whitespace-normal sm:flex-row sm:gap-2 sm:px-2 sm:text-sm ${value === tab ? "border-emerald-700 bg-emerald-50/70 font-semibold text-emerald-900 hover:bg-emerald-50" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
          >
            <Icon size={15} className="shrink-0" aria-hidden="true" />
            <span>{labels[tab] ?? tab}</span>
            {counts[tab] !== undefined && (
              <span className="hidden rounded-full sm:inline-block bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                {counts[tab]}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
export function TaskBreadcrumbs({
  projectId,
  taskId,
  includeCurrent = false,
}: {
  projectId: string;
  taskId: string;
  includeCurrent?: boolean;
}) {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector((s) => s.tasks.entities);
  const task = tasks[taskId];
  const chain = [];
  const seen = new Set<string>([taskId]);
  let parent = task?.parentTaskId;
  while (parent && !seen.has(parent) && chain.length < 20) {
    seen.add(parent);
    const value = tasks[parent];
    chain.unshift({ id: parent, title: value?.title ?? "Parent task" });
    parent = value?.parentTaskId;
  }
  const missingId = chain.find((entry) => !tasks[entry.id])?.id;
  useEffect(() => {
    if (missingId) {
      const request = dispatch(loadTask({ projectId, taskId: missingId }));
      return () => request.abort();
    }
  }, [dispatch, projectId, missingId]);
  return (
    <nav
      aria-label="Task hierarchy"
      className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-500"
    >
      <Link
        className="hover:text-emerald-800"
        href={`/projects/${projectId}/tasks`}
      >
        Tasks
      </Link>
      {chain.map((entry) => (
        <span className="contents" key={entry.id}>
          <span aria-hidden="true">/</span>
          <Link
            className="max-w-56 truncate hover:text-emerald-800"
            href={`/projects/${projectId}/tasks/${entry.id}`}
          >
            {entry.title}
          </Link>
        </span>
      ))}
      {includeCurrent && (
        <>
          <span aria-hidden="true">/</span>
          <Link
            className="max-w-64 truncate hover:text-emerald-800"
            href={`/projects/${projectId}/tasks/${taskId}`}
          >
            {task?.title ?? "Task"}
          </Link>
        </>
      )}
    </nav>
  );
}

export const workDetailTabs = [
  "Task Information",
  "Task Resources",
  "Task Force",
] as const;

export function useDetailTab() {
  const tabs = workDetailTabs;
  const params = useSearchParams();
  const selected = params.get("section");
  const value =
    tabs.find((tab) => tab.toLowerCase().replaceAll(" ", "-") === selected) ??
    (selected === "documents" || selected === "deliverables"
      ? tabs[1]
      : undefined) ??
    tabs[0];
  const select = (tab: string) => {
    const url = new URL(window.location.href);
    if (tab === tabs[0]) url.searchParams.delete("section");
    else
      url.searchParams.set("section", tab.toLowerCase().replaceAll(" ", "-"));
    window.history.replaceState(null, "", url);
  };
  return [value, select, selected] as const;
}
