import type { TaskSummary } from "@/features/tasks/interfaces/task-types";

export function requestParticipantNames(tasks: TaskSummary[]) {
  const names: Record<string, string> = {};
  for (const task of tasks) {
    if (task.reportee) names[task.reportee.id] = task.reportee.displayName;
    for (const assignee of task.assignees ?? [])
      names[assignee.id] = assignee.displayName;
  }
  return names;
}
