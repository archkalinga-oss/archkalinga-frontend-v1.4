import type { components } from "@/shared/api/schema";
import { requestActionLabels } from "../enums/change-request";
export type ChangeRequest =
  components["schemas"]["ChangeRequestsController_read"];
export type RequestCommand =
  components["schemas"]["RequestChangeRequestActionDto"];
export function permittedRequestActions(
  request: Pick<ChangeRequest, "capabilities">,
) {
  return (
    Object.keys(requestActionLabels) as RequestCommand["action"][]
  ).filter((action) => request.capabilities[action] === true);
}
export function requestRecovery(code: string) {
  if (/REVISION|STALE/.test(code))
    return "This request changed. Review the refreshed responsibility, solution and linked work before submitting your preserved explanation again.";
  if (code === "REQUEST_WORK_INCOMPLETE")
    return "Required work is unfinished. Review the refreshed linked tasks before continuing.";
  if (
    code === "REQUEST_ACTION_FORBIDDEN" ||
    code === "AUTHORIZATION_CHANGED_RETRY"
  )
    return "Responsibility or access changed. Review the current permitted actions before continuing.";
  if (code === "IDEMPOTENCY_KEY_REUSED")
    return "This retry key belongs to a different payload. Review your explanation and submit a new intent.";
  return undefined;
}

export function requestDraftChanged(
  reason: string,
  revision: number | undefined,
  currentRevision: number,
) {
  return (
    !!reason.trim() && revision !== undefined && revision !== currentRevision
  );
}
