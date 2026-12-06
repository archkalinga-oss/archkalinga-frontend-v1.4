import type { TaskState } from "../interfaces/task-state";

/** Tree cards alone never authorize showing the protected canonical edit form. */
export function taskEditAccess(state: TaskState, taskId: string) {
  if (state.detailLoading[taskId] || !state.detailRequests[taskId])
    return "checking";
  if (state.detailErrors[taskId])
    return state.detailDenied[taskId] ? "denied" : "unverified";
  if (!state.entities[taskId]?.capabilities?.canManage) return "denied";
  return "allowed";
}
