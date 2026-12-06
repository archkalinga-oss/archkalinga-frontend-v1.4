"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import {
  ChecklistActions,
  type ChecklistActionDraft,
} from "@/features/tasks/components/checklist-actions";
import { loadTask } from "@/features/tasks/thunks/task-thunks";
import { Feedback } from "@/shared/components/feedback";
import { userMessage } from "@/shared/lib/user-message";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";

import type { Dispatch, SetStateAction } from "react";
import { actionLabels } from "../../constants/board";
import type { BoardWorkflow as Workflow } from "../../interfaces/board";
export function BoardWorkflowDialog({
  projectId,
  workflow,
  workflowDraft,
  setWorkflowDraft,
  closeWorkflow,
}: {
  projectId: string;
  workflow: Workflow | undefined;
  workflowDraft: Partial<ChecklistActionDraft> | undefined;
  setWorkflowDraft: Dispatch<
    SetStateAction<Partial<ChecklistActionDraft> | undefined>
  >;
  closeWorkflow: (completed?: boolean) => void;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tasks);
  const item = workflow ? state.checklists[workflow.item.id] : undefined;
  const workflowTaskId = workflow?.item.taskId;
  useEffect(() => {
    if (!workflowTaskId) return;
    const pending = dispatch(loadTask({ projectId, taskId: workflowTaskId }));
    return () => pending.abort();
  }, [dispatch, projectId, workflowTaskId]);

  return (
    <Modal
      open={Boolean(workflow)}
      onOpenChange={(open) => {
        if (!open && !state.saving) closeWorkflow();
      }}
      title={decodeDisplayText(
        workflow?.transition?.alternatives
          ? "Return from review"
          : workflow?.transition?.action === "REOPEN"
            ? "Reopen accepted work"
            : workflow?.transition
              ? (actionLabels[workflow.transition.action] ?? "Confirm move")
              : "Checklist workflow",
      )}
      description={decodeDisplayText(
        workflow?.destination
          ? `Move “${workflow.item.title}” to ${workflow.destination}.`
          : workflow?.item.title,
      )}
    >
      {workflow && (
        <div className="grid gap-4">
          {state.detailLoading[workflow.item.taskId] ||
          (!item && !state.detailRequests[workflow.item.taskId]) ? (
            <p role="status">Checking current workflow permissions…</p>
          ) : state.detailErrors[workflow.item.taskId] ? (
            <Feedback
              message={state.detailErrors[workflow.item.taskId]}
              fallback="Could not load current workflow permissions."
              onRetry={() =>
                void dispatch(
                  loadTask({ projectId, taskId: workflow.item.taskId }),
                )
              }
            />
          ) : item ? (
            <ChecklistActions
              key={item.id}
              item={item}
              initialTransition={workflow.transition}
              draft={workflowDraft}
              onDraftChange={(patch) =>
                setWorkflowDraft((previous) => ({ ...previous, ...patch }))
              }
              onCompleted={() => closeWorkflow(true)}
              onCancel={closeWorkflow}
            />
          ) : (
            <p>This checklist is no longer available.</p>
          )}
          {state.error && (
            <p role="alert" className="text-rose-800">
              {userMessage(
                state.error,
                "The workflow action could not be saved. Please try again.",
              )}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
