"use client";
import { workDetailTabs } from "@/features/tasks/constants/detail-tabs";
import { useSearchParams } from "next/navigation";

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
