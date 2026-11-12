"use client";
import { updateStatus } from "@/features/projects/thunks/project-settings-thunks";
import { loadProject } from "@/features/projects/thunks/project-thunks";
import type { ChecklistItem } from "@/features/tasks/interfaces/task-types";
import { clearFeedback } from "@/features/tasks/slices/task-slice";
import {
  commandChecklist,
  loadChecklistBoard,
} from "@/features/tasks/thunks/task-thunks";
import { userMessage } from "@/shared/lib/user-message";
import { useAppDispatch } from "@/store/hooks";
import { useRef, useState } from "react";

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type {
  BoardColumnModel,
  BoardFeedback,
  BoardDestination as Destination,
  BoardWorkflow as Workflow,
} from "../../interfaces/board";
export function useBoardCommands({
  projectId,
  columns,
  saving,
  setFeedback,
  openWorkflow,
  restoreCardFocusRef,
}: {
  projectId: string;
  columns: BoardColumnModel[];
  saving: boolean;
  setFeedback: Dispatch<SetStateAction<BoardFeedback | undefined>>;
  openWorkflow: (workflow: Workflow) => void;
  restoreCardFocusRef: MutableRefObject<string | undefined>;
}) {
  const dispatch = useAppDispatch();
  const moving = useRef(false);
  const [movingId, setMovingId] = useState<string>();
  async function reorderColumn(sourceId: string, targetId: string) {
    const ordered = columns.slice();
    const from = ordered.findIndex((c) => c.id === sourceId);
    const to = ordered.findIndex((c) => c.id === targetId);
    if (from < 0 || to < 0 || from === to || moving.current) return;
    ordered.splice(to, 0, ordered.splice(from, 1)[0]);
    moving.current = true;
    setMovingId(`column:${sourceId}`);
    try {
      // Each existing status uses its own revision; a conflict stops further writes.
      for (const [rank, column] of ordered.entries()) {
        if (column.status && column.status.rank !== rank)
          await dispatch(
            updateStatus({
              projectId,
              id: column.status.id,
              body: {
                name: column.label,
                rank,
                expectedRevision: column.status.revision,
              },
            }),
          ).unwrap();
      }
      setFeedback({ text: "Column order saved for the project." });
    } catch {
      setFeedback({
        text: "Column order could not be fully saved. The board has been refreshed; try again.",
        error: true,
      });
    } finally {
      await dispatch(loadProject(projectId));
      moving.current = false;
      setMovingId(undefined);
    }
  }

  async function placeCard(item: ChecklistItem, beforeItemId: string | null) {
    if (moving.current || !item.statusId) return;
    moving.current = true;
    setMovingId(item.id);
    setFeedback({ text: "Saving card order…" });
    try {
      await dispatch(
        commandChecklist({
          projectId,
          taskId: item.taskId,
          itemId: item.id,
          body: {
            action: "PLACE",
            targetStatusId: item.statusId,
            placement: { beforeItemId },
            expectedRevision: item.revision,
            idempotencyKey: crypto.randomUUID(),
          },
        }),
      ).unwrap();
      await dispatch(loadChecklistBoard({ projectId })).unwrap();
      restoreCardFocusRef.current = item.id;
      setFeedback({ text: `Order saved for “${item.title}”.` });
    } catch {
      setFeedback({
        text: "The card could not be reordered. Refresh the board and try again.",
        error: true,
      });
    } finally {
      moving.current = false;
      setMovingId(undefined);
    }
  }

  async function move(item: ChecklistItem, destination: Destination) {
    if (moving.current || saving) return;
    setFeedback(undefined);
    if (destination.transition.action !== "MOVE") {
      dispatch(clearFeedback());
      openWorkflow({
        item,
        transition: destination.transition,
        destination: destination.label,
      });
      return;
    }
    moving.current = true;
    setMovingId(item.id);
    setFeedback({ text: `Moving “${item.title}”…` });
    try {
      await dispatch(
        commandChecklist({
          projectId,
          taskId: item.taskId,
          itemId: item.id,
          body: {
            ...destination.transition,
            expectedRevision: item.revision,
            idempotencyKey: crypto.randomUUID(),
          },
        }),
      ).unwrap();
      restoreCardFocusRef.current = item.id;
      setFeedback({ text: `“${item.title}” moved to ${destination.label}.` });
    } catch (error) {
      const message =
        typeof error === "object" && error && "message" in error
          ? String(error.message)
          : error;
      setFeedback({
        text: userMessage(
          message,
          "The move could not be confirmed. Refresh the board before trying again.",
        ),
        error: true,
      });
    } finally {
      moving.current = false;
      setMovingId(undefined);
    }
  }

  return { movingId, reorderColumn, placeCard, move };
}
