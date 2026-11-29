import { isBranchedSource } from "../branched-source";
import type {
  ChecklistBoardItem,
  ChecklistCommand,
} from "../../interfaces/task-types";

export type BoardTransition = {
  action: ChecklistCommand["action"];
  targetStatusId?: string;
  alternatives?: ("REJECT" | "WITHDRAW")[];
};

type Destination = { id: string; stage: string; canonical?: boolean };
export function boardTransition(
  item: Pick<
    ChecklistBoardItem,
    "effectiveStage" | "capabilities" | "linkedChildTaskId"
  >,
  stage: string,
  destination?: Destination,
): BoardTransition | { reason: string } {
  if (!["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"].includes(stage))
    return { reason: "This column is not a workflow destination." };
  const reviewActions = (["REJECT", "WITHDRAW"] as const).filter((action) =>
    item.capabilities.some((cap) => cap.action === action && cap.allowed),
  );
  const action =
    stage === "DONE"
      ? "ACCEPT"
      : stage === "IN_REVIEW"
        ? "SUBMIT"
        : item.effectiveStage === "DONE"
          ? "REOPEN"
          : item.effectiveStage === "IN_REVIEW"
            ? (reviewActions[0] ?? "WITHDRAW")
            : "MOVE";
  const capability = item.capabilities.find((cap) => cap.action === action);
  if (isBranchedSource(item))
    return { reason: "Continue this work in its linked child task." };
  if (!capability?.allowed)
    return {
      reason:
        capability?.reason ??
        "This move is unavailable. Use the card’s workflow actions for details.",
    };
  if (
    action === "REOPEN" &&
    (stage !== "IN_PROGRESS" || destination?.canonical === false)
  )
    return {
      reason: "Reopened checklists return to the default In progress column.",
    };
  if (
    ["WITHDRAW", "REJECT"].includes(action) &&
    stage === "TODO" &&
    destination?.canonical === false
  )
    return {
      reason: "Choose the default To do column or an In progress status.",
    };
  if (["MOVE", "WITHDRAW", "REJECT", "REOPEN"].includes(action)) {
    if (!destination || destination.stage !== stage)
      return { reason: "This column has no active destination status." };
    return {
      action,
      targetStatusId: destination.id,
      ...(item.effectiveStage === "IN_REVIEW" && reviewActions.length > 1
        ? { alternatives: reviewActions }
        : {}),
    };
  }
  return { action };
}
