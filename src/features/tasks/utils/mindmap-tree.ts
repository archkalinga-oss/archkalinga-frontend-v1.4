import type { ChecklistItem, TaskSummary } from "../interfaces/task-types";

export type MindmapItem = {
  id: string;
  title: string;
  kind: "project" | "task" | "checklist";
  taskId: string;
  checklistId?: string;
  stage?: string | null;
  percent?: number;
  expandable: boolean;
};

/** Build only visible branches. A path guard also tolerates malformed cycles. */
export function buildMindmapTree(
  tasks: TaskSummary[],
  entities: Record<string, TaskSummary>,
  checklistIds: Record<string, string[]>,
  checklists: Record<string, ChecklistItem>,
  expanded: ReadonlySet<string>,
  project?: { id: string; title: string },
) {
  const items: MindmapItem[] = [];
  const links: { source: string; target: string }[] = [];
  const seen = new Set<string>();
  const projectNodeId = project ? `project:${project.id}` : undefined;
  if (project && projectNodeId) {
    items.push({
      id: projectNodeId,
      title: project.title,
      kind: "project",
      taskId: project.id,
      expandable: tasks.length > 0,
    });
    if (!expanded.has(projectNodeId)) return { items, links };
  }
  const scope = new Map(tasks.map((task) => [task.id, task]));
  function visit(task: TaskSummary, parent?: string) {
    const id = `task:${task.id}`;
    if (seen.has(id)) return;
    seen.add(id);
    const detail = { ...task, ...entities[task.id] };
    const ids = checklistIds[task.id];
    const checklist = (ids ?? []).flatMap((id) =>
      checklists[id] ? [checklists[id]] : [],
    );
    const branched = new Set(
      checklist.map((item) => item.linkedChildTaskId).filter(Boolean),
    );
    const children = new Map(
      (detail.children ?? []).map((child) => [child.id, child]),
    );
    for (const child of tasks)
      if (child.parentTaskId === task.id) children.set(child.id, child);
    items.push({
      id,
      title: detail.title,
      kind: "task",
      taskId: task.id,
      stage: detail.stage,
      percent: detail.percent,
      expandable:
        ids === undefined || checklist.length > 0 || children.size > 0,
    });
    if (parent) links.push({ source: parent, target: id });
    if (!expanded.has(id)) return;
    for (const entry of checklist) {
      const checklistId = `checklist:${entry.id}`;
      items.push({
        id: checklistId,
        title: entry.title,
        kind: "checklist",
        taskId: task.id,
        checklistId: entry.id,
        stage: entry.effectiveStage,
        expandable: !!entry.linkedChildTaskId,
      });
      links.push({ source: id, target: checklistId });
      if (entry.linkedChildTaskId && expanded.has(checklistId)) {
        const child = entities[entry.linkedChildTaskId] ??
          children.get(entry.linkedChildTaskId) ??
          scope.get(entry.linkedChildTaskId) ?? {
            id: entry.linkedChildTaskId,
            title: "Branch task",
          };
        visit(child, checklistId);
      }
    }
    for (const child of children.values())
      if (!branched.has(child.id)) visit(child, id);
  }
  for (const task of tasks)
    if (!task.parentTaskId || !scope.has(task.parentTaskId))
      visit(task, projectNodeId);
  // Retain a starting point even when malformed data contains a cycle.
  if (!seen.size && tasks.length) visit(tasks[0], projectNodeId);
  return { items, links };
}
