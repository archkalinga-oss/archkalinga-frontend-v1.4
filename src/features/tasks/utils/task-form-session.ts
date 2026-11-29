/** Revisions and titles are deliberately excluded: refreshed props must preserve an active draft. */
export function taskFormSessionKey({
  projectId,
  taskId,
  branchFrom,
}: {
  projectId: string;
  taskId?: string;
  branchFrom?: { checklistItemId: string };
}) {
  return JSON.stringify([
    projectId,
    taskId ?? null,
    branchFrom?.checklistItemId ?? null,
  ]);
}
