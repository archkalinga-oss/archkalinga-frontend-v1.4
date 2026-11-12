import type { RootState } from "@/store/store";
import type { BoardTransition } from "../utils/boards/board-transition";
import type { ChecklistItem } from "./task-types";
export type BoardProject = NonNullable<RootState["projects"]["current"]>;
export type BoardStatus = BoardProject["statuses"][number];
export type BoardColumnModel = {
  id: string;
  stage: BoardStatus["stage"];
  label: string;
  status?: BoardStatus;
};
export type BoardDestination = BoardColumnModel & {
  transition: BoardTransition;
};
export type BoardWorkflow = {
  item: ChecklistItem;
  transition?: BoardTransition;
  destination?: string;
};
export type BoardFeedback = { text: string; error?: boolean };
