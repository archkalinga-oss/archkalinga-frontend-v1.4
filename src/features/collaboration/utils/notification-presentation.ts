import { normalizeText } from "@/shared/lib/normalize-text";
import type { components } from "@/shared/api/schema";
export type InboxNotification =
  components["schemas"]["NotificationsController_list"]["items"][number];
export function notificationTarget(item: InboxNotification) {
  const target = item.destination;
  if (target.kind === "ASSIGNMENT_OFFER")
    return {
      href: `/notifications/assignments/${target.projectId}/${target.id}`,
      label: "Review assignment offer",
    };
  if (target.kind === "CHECKLIST")
    return {
      href: `/projects/${target.projectId}/tasks/${target.taskId}/checklists/${target.id}${target.submissionId ? `?submission=${target.submissionId}` : ""}`,
      label: target.submissionId ? "View submission" : "View checklist",
    };
  if (item.kind === "TASK_ASSIGNMENT_REQUESTED")
    return { href: "/notifications", label: "Review assignment request" };
  if (target.kind === "ACCOUNT_SECURITY")
    return { href: "/account?section=security", label: "View account" };
  if (target.kind === "PROJECT" && "id" in target && target.id)
    return { href: `/projects/${target.id}`, label: "View project" };
  if (target.kind === "INVITATION")
    return { href: "/invitations", label: "View invitation" };
  const projectId = "projectId" in target ? target.projectId : item.projectId;
  const id = "id" in target ? target.id : null;
  if (target.kind === "CHANGE_REQUEST" && projectId && id)
    return {
      href: `/projects/${projectId}/change-requests/${id}`,
      label: "View change request",
    };
  if (target.kind === "TASK" && projectId && id)
    return { href: `/projects/${projectId}/tasks/${id}`, label: "View task" };
  if (item.projectId && item.taskId)
    return {
      href: `/projects/${item.projectId}/tasks/${item.taskId}`,
      label: "View task",
    };
  if (item.projectId)
    return { href: `/projects/${item.projectId}`, label: "View project" };
  return null;
}
export function notificationCategory(kind: string) {
  if (kind.startsWith("CHANGE_REQUEST_")) return "Change request";
  if (/INVIT/.test(kind)) return "Invitation";
  if (/SUBMIT|REVIEW/.test(kind)) return "Ready for review";
  if (/REJECT|CORRECTION/.test(kind)) return "Changes requested";
  if (/ACCEPT/.test(kind)) return "Work accepted";
  if (/COMMENT/.test(kind)) return "Comment";
  if (/ASSIGN/.test(kind)) return "Assignment";
  return "Project update";
}

export function notificationTitle(item: InboxNotification) {
  if (item.title.toLowerCase() !== item.kind.toLowerCase().replaceAll("_", " "))
    return normalizeText(item.title);
  const titles: Record<string, string> = {
    CHECKLIST_MOVE: "Checklist progress updated",
    CHECKLIST_PLACE: "Checklist order updated",
    CHECKLIST_SUBMIT: "Checklist submitted for review",
    CHECKLIST_ACCEPT: "Checklist accepted",
    CHECKLIST_REJECT: "Checklist needs changes",
    CHECKLIST_WITHDRAW: "Submission withdrawn",
    CHECKLIST_REOPENED: "Checklist reopened",
    TASK_ASSIGNMENT_REQUESTED: "Task awaiting your acceptance",
    TASK_ASSIGNED: "Task assignment updated",
    TASK_REPORTEE_CHANGED: "Task reportee changed",
    COMMENT_CREATED: "New comment",
    PROJECT_INVITED: "You’re invited to a project",
    WORKSPACE_INVITED: "You’re invited to a workspace",
    CHANGE_REQUEST_CREATED: "New change request",
    CHANGE_REQUEST_ESCALATE: "Change request raised",
    CHANGE_REQUEST_REQUIRE_WORK: "Resolution work required",
    CHANGE_REQUEST_PROPOSE_RESOLUTION: "Solution proposed",
    CHANGE_REQUEST_PASS_DOWN: "Solution passed to you",
    CHANGE_REQUEST_ACCEPT: "Solution accepted",
    CHANGE_REQUEST_RETURN: "Solution returned for clarification",
    CHANGE_REQUEST_CLOSE: "Request closed without resolution",
    CHANGE_REQUEST_REOPEN: "Change request reopened",
    CHANGE_REQUEST_TRANSFER: "Request responsibility transferred",
    CHANGE_REQUEST_TASK_LINKED: "Related work linked",
    CHANGE_REQUEST_MESSAGE_ADDED: "New request message",
    CHANGE_REQUEST_REVIEW: "Change request ready for review",
    CHANGE_REQUEST_RESOLVE: "Change request resolved",
  };
  return titles[item.kind] ?? normalizeText(item.title);
}
