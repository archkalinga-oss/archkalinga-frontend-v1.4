import type { TaskSummary } from "../interfaces/task-types";
export function taskHierarchy(
  tasks: TaskSummary[],
  collapsed: ReadonlySet<string> = new Set(),
) {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const children = new Map<string, TaskSummary[]>();
  for (const task of tasks) {
    if (task.parentTaskId && byId.has(task.parentTaskId)) {
      const siblings = children.get(task.parentTaskId) ?? [];
      siblings.push(task);
      children.set(task.parentTaskId, siblings);
    }
  }
  const visited = new Set<string>();
  const rows: { task: TaskSummary; depth: number; hasChildren: boolean }[] = [];
  function visit(task: TaskSummary, depth: number) {
    if (visited.has(task.id)) return;
    visited.add(task.id);
    rows.push({ task, depth, hasChildren: children.has(task.id) });
    if (!collapsed.has(task.id))
      for (const child of children.get(task.id) ?? []) visit(child, depth + 1);
  }
  const roots = tasks.filter(
    (task) => !task.parentTaskId || !byId.has(task.parentTaskId),
  );
  for (const root of roots) visit(root, 0);
  // A malformed cycle must remain inspectable without recursing indefinitely.
  if (!roots.length && tasks.length) visit(tasks[0], 0);
  return rows;
}
