/** Explain each local branching restriction; the server remains authoritative. */
export function checklistBranchDisabledReason({
  stage,
  linkedChildTaskId,
  canExecute,
  busy = false,
}: {
  stage?: string | null;
  linkedChildTaskId?: string | null;
  canExecute: boolean;
  busy?: boolean;
}): string | undefined {
  const reasons: string[] = [];
  if (linkedChildTaskId)
    return "This checklist already has a child task. Open the linked task to continue.";
  if (stage === "DONE")
    reasons.push("Reopen this completed checklist before adding a child task.");
  if (stage === "IN_REVIEW")
    reasons.push(
      "This checklist is in review. Return it to work before adding a child task.",
    );
  if (!canExecute)
    reasons.push(
      "Only an accepted assignee of this task can add a child task.",
    );
  if (busy) reasons.push("Wait for the current action to finish.");
  return reasons.length ? reasons.join(" ") : undefined;
}
