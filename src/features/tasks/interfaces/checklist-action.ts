import type { ReactNode } from "react";
import type { BoardTransition } from "../utils/boards/board-transition";
import type { ChecklistCommand, ChecklistItem } from "./task-types";
export type ChecklistActionDraft = {
  action?: ChecklistCommand["action"];
  actionRevision: number;
  note: string;
  target: string;
  retry?: { json: string; key: string; uncertain?: boolean };
};

export type ChecklistActionsProps = {
  item: ChecklistItem;
  initialTransition?: BoardTransition;
  onCompleted?: () => void;
  onCancel?: () => void;
  missingDeliverables?: number;
  preferDeliverables?: boolean;
  resubmitting?: boolean;
  deliverablesAction?: ReactNode;
  draft?: Partial<ChecklistActionDraft>;
  onDraftChange?: (patch: Partial<ChecklistActionDraft>) => void;
};
