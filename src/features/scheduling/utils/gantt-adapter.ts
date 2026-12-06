import { decodeDisplayText } from "@/shared/lib/normalize-text";
import type { TaskSummary } from "@/features/tasks/interfaces/task-types";
import type { ScheduleState } from "../interfaces/schedule-state";
type ScheduleProjection = NonNullable<ScheduleState["projection"]>;
/** Exceptions keep individual toggles while the default also applies to later pages. */
export function collapsedScheduleIds(
  items: Pick<ScheduleProjection["items"][number], "id">[],
  collapsedByDefault: boolean,
  exceptions: ReadonlySet<string>,
) {
  return new Set(
    items
      .filter((item) => collapsedByDefault !== exceptions.has(item.id))
      .map((item) => item.id),
  );
}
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
    text: decodeDisplayText(
      item.kind === "task"
        ? (tasks[item.id]?.title ?? item.currentTitle)
        : item.currentTitle,
    ),
    start: parseLocalDate(item.earlyStart),
    end: parseLocalDate(item.earlyFinish),
    type: "task",
    scheduleCritical: item.critical,
    totalFloatDays: item.totalFloatDays,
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

/** Keep ancestors for search results and safely flatten expanded scheduled branches. */
export function toScheduleRows(
  items: ScheduleProjection["items"],
  tasks: Record<string, TaskSummary>,
  collapsed: ReadonlySet<string>,
  query = "",
) {
  const scope = new Map(items.map((item) => [item.id, item]));
  const parents = new Map(
    items.map((item) => [
      item.id,
      item.kind === "checklist"
        ? item.parentTaskId
        : (tasks[item.id]?.parentTaskId ?? item.parentTaskId),
    ]),
  );
  const title = (item: ScheduleProjection["items"][number]) =>
    item.kind === "task"
      ? (tasks[item.id]?.title ?? item.currentTitle)
      : item.currentTitle;
  const search = query.trim().toLocaleLowerCase();
  const included = new Set<string>();
  for (const item of items) {
    if (search && !title(item).toLocaleLowerCase().includes(search)) continue;
    let id: string | null | undefined = item.id;
    const path = new Set<string>();
    while (id && scope.has(id) && !path.has(id)) {
      path.add(id);
      included.add(id);
      id = parents.get(id);
    }
  }
  const children = new Map<string, typeof items>();
  for (const item of items) {
    const parent = parents.get(item.id);
    if (parent && parent !== item.id && scope.has(parent))
      children.set(parent, [...(children.get(parent) ?? []), item]);
  }
  const rows: {
    item: (typeof items)[number];
    title: string;
    depth: number;
    expandable: boolean;
  }[] = [];
  const visited = new Set<string>();
  function visit(item: (typeof items)[number], depth: number) {
    if (visited.has(item.id) || !included.has(item.id)) return;
    visited.add(item.id);
    const branch = children.get(item.id) ?? [];
    rows.push({
      item,
      title: title(item),
      depth,
      expandable: branch.some((child) => included.has(child.id)),
    });
    if (!search && collapsed.has(item.id)) {
      function skip(id: string) {
        if (visited.has(id)) return;
        visited.add(id);
        for (const child of children.get(id) ?? []) skip(child.id);
      }
      for (const child of branch) skip(child.id);
      return;
    }
    for (const child of branch) visit(child, depth + 1);
  }
  for (const item of items) {
    const parent = parents.get(item.id);
    if (!parent || parent === item.id || !scope.has(parent)) visit(item, 0);
  }
  for (const item of items) visit(item, 0);
  return rows;
}
