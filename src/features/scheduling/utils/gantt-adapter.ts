import type { TaskSummary } from "@/features/tasks/interfaces/task-types";
import type { ScheduleState } from "../interfaces/schedule-state";
type ScheduleProjection = NonNullable<ScheduleState["projection"]>;
/** Date-only backend values use local calendar days, without UTC conversion. */
export function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}
const ganttLinkTypes = { FS: "e2s", SS: "s2s", FF: "e2e", SF: "s2e" };
export function toGanttTasks(
  items: ScheduleProjection["items"],
  tasks: Record<string, TaskSummary>,
) {
  return items.map((item) => ({
    id: item.id,
    text:
      item.kind === "task"
        ? (tasks[item.id]?.title ?? item.currentTitle)
        : item.currentTitle,
    start: parseLocalDate(item.earlyStart),
    end: parseLocalDate(item.earlyFinish),
    type: "task",
  }));
}
export function toGanttLinks(
  items: ScheduleProjection["items"],
  dependencies: ScheduleProjection["dependencies"],
) {
  const visibleIds = new Set(items.map((item) => item.id));
  return dependencies
    .filter(
      (dependency) =>
        visibleIds.has(dependency.predecessorId) &&
        visibleIds.has(dependency.successorId),
    )
    .map((dependency) => ({
      id: dependency.id,
      source: dependency.predecessorId,
      target: dependency.successorId,
      type: ganttLinkTypes[dependency.type],
    }));
}
