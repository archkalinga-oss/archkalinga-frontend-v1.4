import type { RootState } from "@/store/store";
export function selectServiceConnectionStatus(
  state: RootState,
): "checking" | "available" | "unavailable" {
  if (state.health.loading) return "checking";
  return state.health.available ? "available" : "unavailable";
}
