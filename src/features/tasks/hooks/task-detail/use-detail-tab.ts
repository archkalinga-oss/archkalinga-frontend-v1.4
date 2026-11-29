"use client";
import { workDetailTabs } from "@/features/tasks/constants/detail-tabs";
import { useSearchParams } from "next/navigation";

export function useDetailTab(tabs: readonly string[] = workDetailTabs) {
  const params = useSearchParams();
  const selected = params.get("section");
  const value =
    tabs.find((tab) => tab.toLowerCase().replaceAll(" ", "-") === selected) ??
    (selected === "deliverables"
      ? tabs.includes("Expected outputs")
        ? "Expected outputs"
        : tabs.includes("Documents")
          ? "Documents"
          : "Task Resources"
      : selected === "documents" || selected === "task-resources"
        ? tabs.includes("Documents")
          ? "Documents"
          : "Task Resources"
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
