"use client";
import { boardStages } from "@/features/tasks/constants/board-stages";
import type { BoardFilters } from "@/features/tasks/interfaces/board-filters";
import { useSearchParams } from "next/navigation";

export function useBoardFilters() {
  const params = useSearchParams();
  const filters: BoardFilters = {
    filter: params.get("filter") ?? "",
    stage: boardStages.some(({ id }) => id === params.get("stage"))
      ? params.get("stage")!
      : "",
    task: params.get("task") ?? "",
    mine: params.get("mine") === "true",
    review: params.get("review") === "true",
  };

  function updateFilters(values: Partial<BoardFilters>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, String(value));
      else next.delete(key);
    }
    window.history.replaceState(null, "", `?${next}`);
  }

  return { filters, updateFilters };
}
