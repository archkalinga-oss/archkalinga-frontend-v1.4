import { isBranchedSource } from "./branched-source";
import type { ChecklistItem } from "../interfaces/task-types";

export const submissionOutcome = (outcome: string) =>
  ({
    PENDING: "Awaiting review",
    ACCEPTED: "Accepted",
    REJECTED: "Changes requested",
    WITHDRAWN: "Withdrawn by assignee",
  })[outcome] ?? "Review recorded";

export function checklistNextAction(
  item: Pick<
    ChecklistItem,
    "effectiveStage" | "capabilities" | "linkedChildTaskId"
  >,
) {
  const allowed = (action: string) =>
    item.capabilities.some((cap) => cap.action === action && cap.allowed);
  if (isBranchedSource(item)) return "Continues in child task";
  if (item.effectiveStage === "DONE") return "Accepted";
  if (!item.capabilities.length) return "Checking next action…";
  if (item.effectiveStage === "IN_REVIEW")
    return allowed("ACCEPT")
      ? "Your review is needed"
      : "Awaiting reportee review";
  if (allowed("MOVE") || allowed("SUBMIT"))
    return item.effectiveStage === "TODO"
      ? "Ready for you to start"
      : "Your work to complete";
  return "With the task’s assignees";
}

/** Compare actual versions, not file names or upload counts. Unknown reads stay unknown. */
export function correctionFileState(
  files: {
    id: string;
    uploaded: boolean | null;
    attachmentId?: string | null;
  }[],
  evidence: { documentId: string; attachmentId: string | null }[],
): "unchanged" | "updated" | "unknown" {
  if (!files.length) return "unknown";
  if (
    files.some(
      (file) =>
        file.uploaded &&
        file.attachmentId &&
        evidence.some(
          (old) =>
            old.documentId === file.id &&
            old.attachmentId !== file.attachmentId,
        ),
    )
  )
    return "updated";
  if (
    files.every(
      (file) =>
        file.uploaded &&
        file.attachmentId &&
        evidence.some(
          (old) =>
            old.documentId === file.id &&
            old.attachmentId === file.attachmentId,
        ),
    )
  )
    return "unchanged";
  return "unknown";
}

/** Explain the result and next handoff, using the workflow action that succeeded. */
export function checklistActionMessage(action: string) {
  return (
    {
      MOVE: "Checklist moved. Submit the completed work when it is ready for review.",
      SUBMIT:
        "Submitted for review. The reportee can now accept the work or request changes.",
      ACCEPT:
        "Submission accepted. This checklist is complete and task progress has been updated.",
      REJECT:
        "Changes requested. The assignees can read your feedback and resubmit the corrected work.",
      WITHDRAW:
        "Submission withdrawn. You can continue working and submit it again when ready.",
      REOPEN:
        "Checklist reopened. Earlier submissions and accepted evidence remain in history.",
      PLACE: "Checklist position updated.",
    }[action] ?? "Checklist updated."
  );
}
