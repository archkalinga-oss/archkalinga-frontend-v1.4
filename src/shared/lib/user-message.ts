import { normalizeText } from "./normalize-text";
/** Presentation only. Keep diagnostic codes/details in the original error state. */
export function userMessage(
  value: unknown,
  fallback = "Something didn’t go through. Please try again.",
): string {
  const raw =
    typeof value === "string"
      ? value
      : value instanceof Error
        ? value.message
        : "";
  const code = raw.toUpperCase().replaceAll("_", " ");
  if (/INVALID SECURITY TOKEN|INVALID OTP|OTP EXPIRED/.test(code))
    return "That code is invalid or has expired. Check the latest email or request a new code.";
  if (/REAUTHENTICATION REQUIRED/.test(code))
    return "Confirm your password before making this security change.";
  if (
    /UNAUTHORIZED|HTTP 401|SESSION EXPIRED|AUTHENTICATION REQUIRED/.test(code)
  )
    return "Please sign in again to continue.";
  if (/REOPEN REASON REQUIRED/.test(code))
    return "Explain why the accepted work needs to reopen before continuing.";
  if (/ASSIGNEE MEMBERSHIP REQUIRED/.test(code))
    return "A selected person’s membership is unavailable. Refresh the task’s assignments and try again. Your draft is retained.";
  if (/DISCOVERY UNAVAILABLE/.test(code))
    return "People discovery is disabled for this workspace. Ask a workspace owner to enable it.";
  if (/WORKSPACE MEMBERSHIP REQUIRED/.test(code))
    return "Join the workspace first, then accept this project invitation. Ask the inviter for a workspace invitation.";
  if (/EMAIL VERIFICATION REQUIRED/.test(code))
    return "Verify your email before continuing. Use the code in your verification email.";
  if (/INVITE RECIPIENT MISMATCH/.test(code))
    return "This invitation belongs to a different email address. Sign in with the address it was sent to.";
  if (/INVITE UNAVAILABLE/.test(code))
    return "This invitation has expired or was cancelled. Ask the inviter for a new one.";
  if (/FORBIDDEN|HTTP 403|PERMISSION DENIED|ACCESS DENIED/.test(code))
    return "You don’t have access to make this change. Contact your workspace owner if you need help.";
  if (
    /CHECKLIST DEFINITION LOCKED|DOCUMENT DEFINITION LOCKED|IMMUTABLE|ACCEPTED WORK/.test(
      code,
    )
  )
    return "This work has protected history. Keep its definition unchanged, or use the permitted Reopen action before changing it. Your draft is retained.";
  if (/BRANCH DATES OUTSIDE PARENT/.test(code))
    return "Branch dates must fit the parent task’s permitted date window. Adjust the planning inputs and try again. Your draft is retained.";
  if (/UNCERTAIN/.test(code))
    return "The save outcome could not be confirmed. Retry the original save before changing this request.";
  if (/BRANCH CHECKLIST REQUIRED/.test(code))
    return "Add at least one checklist item for the child task’s assignees to complete, then save again.";
  if (
    /BRANCHED SOURCE NOT EXECUTABLE|BRANCHED SOURCE READ ONLY|ALREADY BRANCHED/.test(
      code,
    )
  )
    return "This checklist continues in a child task. Open the linked child task to work on its checklists.";
  if (/CURRENT REPORTEE REQUIRED/.test(code))
    return "Only the task’s current owning reportee can make this decision. Ask them to review or reopen the work.";
  if (/EXPLICIT REVIEW RESOLUTION REQUIRED/.test(code))
    return "Review the submission, then choose Accept and mark done or Request changes. Moving a card does not record a review decision.";
  if (/EXPLICIT REOPEN REQUIRED/.test(code))
    return "This work has review history. Keep its definition unchanged, or ask the owning reportee to reopen it before making changes.";
  if (/ONLY EMPTY TASK CAN BE DELETED/.test(code))
    return "This task contains checklist work or child tasks and cannot be deleted. Only empty tasks can be deleted.";
  if (/HISTORICAL WORK CANNOT BE DELETED/.test(code))
    return "This task has recorded documents, discussion or change requests and cannot be deleted. Keep it for reference.";
  if (/REMOVE DEPENDENCIES BEFORE DELETE/.test(code))
    return "This task still has dependency links. Remove those links before deleting an otherwise empty task.";
  if (/ASSIGNEE REQUIRED|EXECUTION AUTHORITY REQUIRED/.test(code))
    return "Only this task’s assignees can submit its work. Ask the task manager to check the assignments.";
  if (
    /ATTACHMENT UNAVAILABLE|DOCUMENT UNAVAILABLE|CONTENT UNAVAILABLE/.test(code)
  )
    return "This file is unavailable or you no longer have access. Check version history or ask the task’s reportee for an available file.";
  if (/FILE REQUIRED|FILE PART MISMATCH|EMPTY FILE/.test(code))
    return "The selected file could not be attached. Choose a nonempty file and try again; your other task details have been kept.";
  if (/DEPENDENCY CYCLE|HIERARCHY CYCLE|ANCESTOR DEPENDENCY/.test(code))
    return "These links would make work depend on itself. Remove the circular dependency and try again.";
  if (
    /INVALID MANUAL SCHEDULE|MANUAL FINISH CONFLICT|MANUAL START CONFLICT/.test(
      code,
    )
  )
    return "These dates cannot fit the task’s duration, dependencies and working calendar. Adjust the planning inputs and try again.";
  if (/DATABASE BUSY/.test(code))
    return "Another change is being saved. Wait a moment, then retry the same action; your draft has been kept.";
  if (
    /FAILED TO FETCH|FETCH FAILED|NETWORKERROR|NETWORK REQUEST FAILED/.test(
      code,
    )
  )
    return "We could not reach the service. Check your connection and retry the same action before changing this draft.";
  if (/VALIDATION FAILED/.test(code)) {
    if (/ASSIGNEE|REPORTEE|MEMBERSHIP/.test(code))
      return "One of the selected people is not valid for this project. Choose an available project member and try again.";
    if (/DURATION/.test(code))
      return "Enter a whole-number duration between 1 and 10,000 working days.";
    if (/DATE/.test(code))
      return "Check the planning dates and use a valid calendar date for each one.";
    if (/TITLE/.test(code))
      return "Enter a title within the displayed length limit.";
    return "Some details could not be saved. Check the required fields and selected values, then try again. Your draft has been kept.";
  }
  if (/CONFLICT|HTTP 409|REVISION|STALE/.test(code))
    return "This has changed since you opened it. Refresh to see the latest version before trying again.";
  if (/TOO MANY|HTTP 429|RATE LIMIT/.test(code))
    return "Let’s give it a moment. Please try again shortly.";
  if (/FILE TOO LARGE|PAYLOAD TOO LARGE|HTTP 413/.test(code))
    return "This file is too large. Choose a smaller file and try again.";
  if (/INVALID CREDENTIAL|INCORRECT PASSWORD/.test(code))
    return "Those sign-in details don’t match. Check them and try again.";
  if (/HTTP 404|NOT FOUND/.test(code))
    return "This item is no longer available, or you may not have access to it.";
  return normalizeText(fallback);
}
export function successMessage(value: string): string {
  const labels: Record<string, string> = {
    "Saved successfully": "Changes saved.",
    "Task package created": "Task created.",
    "Task work updated": "Task updated.",
    "Change saved. Current access has been reloaded.": "Access updated.",
    "Session revoked": "Device signed out.",
    "Security change completed.": "Security settings updated.",
  };
  if (labels[value]) return labels[value];
  // Never surface receipts, internal identifiers, or diagnostic terminology.
  return /server|idempotenc|receipt|HTTP|revision|^[A-Z_ ]+$/.test(value)
    ? "Changes saved."
    : normalizeText(value);
}
