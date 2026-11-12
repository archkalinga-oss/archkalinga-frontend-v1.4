/** Revisions and titles are deliberately excluded: refreshed props must preserve an active draft. */
export function taskFormSessionKey({
  projectId,
  taskId,
  parentTaskId,
  branchFrom,
}: {
  projectId: string;
  taskId?: string;
  parentTaskId?: string;
  branchFrom?: { checklistItemId: string };
}) {
  return JSON.stringify([
    projectId,
    taskId ?? null,
    parentTaskId ?? null,
    branchFrom?.checklistItemId ?? null,
  ]);
}
