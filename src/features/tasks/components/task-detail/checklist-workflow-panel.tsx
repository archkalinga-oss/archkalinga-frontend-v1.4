"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import {
  ChecklistActions,
  type ChecklistActionDraft,
} from "@/features/tasks/components/checklist-actions";
import {
  checklistNextAction,
  correctionFileState,
} from "@/features/tasks/utils/checklist-workflow";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { useAppSelector } from "@/store/hooks";

import type { Dispatch, SetStateAction } from "react";
import type { TaskDetailSummary } from "../../interfaces/task-detail-summary";
import type { ChecklistItem, TaskSummary } from "../../interfaces/task-types";
export function ChecklistWorkflowPanel({
  item,
  task,
  summary,
  tab,
  setTab,
  workflowDraft,
  setWorkflowDraft,
}: {
  item: ChecklistItem;
  task: TaskSummary | undefined;
  summary: TaskDetailSummary | undefined;
  tab: string;
  setTab: (value: string) => void;
  workflowDraft: Partial<ChecklistActionDraft> | undefined;
  setWorkflowDraft: Dispatch<
    SetStateAction<Partial<ChecklistActionDraft> | undefined>
  >;
}) {
  const state = useAppSelector((s) => s.tasks);
  const missingDeliverables =
    summary?.deliverables.filter((file) => file.uploaded === false).length ?? 0;
  const uncheckedDeliverables =
    summary?.deliverables.filter((file) => file.uploaded === null).length ?? 0;
  const uploadedDeliverables =
    summary?.deliverables.filter((file) => file.uploaded === true).length ?? 0;
  const preparing =
    item.effectiveStage === "TODO" || item.effectiveStage === "IN_PROGRESS";
  const canSubmit = item.capabilities.some(
    (capability) => capability.action === "SUBMIT" && capability.allowed,
  );
  const latest =
    state.historyItemId === item.id
      ? state.history
          .filter((entry) => entry.checklistItemId === item.id)
          .toSorted((a, b) => b.attemptNumber - a.attemptNumber)[0]
      : undefined;
  const changesRequested = preparing && latest?.outcome === "REJECTED";
  const correctionFiles =
    changesRequested && summary && latest
      ? correctionFileState(summary.deliverables, latest.evidence)
      : "unknown";
  const reviewerName =
    state.members?.items.find(
      (member) => member.membershipId === task?.reporteeMembershipId,
    )?.displayName ??
    task?.reportee?.displayName ??
    "the task’s reportee";
  const preferDeliverables =
    item.effectiveStage === "IN_PROGRESS" &&
    (missingDeliverables > 0 ||
      (changesRequested && correctionFiles === "unchanged")) &&
    !!task?.capabilities?.canExecute;
  return (
    <section className="work-handoff rounded-2xl border p-4 sm:p-5">
      <h2 className="mb-2 text-sm font-semibold">
        {decodeDisplayText(
          changesRequested ? "Changes requested" : checklistNextAction(item),
        )}
      </h2>
      <p className="mb-3 text-sm leading-relaxed text-slate-600">
        {decodeDisplayText(
          item.effectiveStage === "IN_REVIEW"
            ? `Next: ${reviewerName} reviews the captured submission. Acceptance marks this checklist done; requesting changes returns it for corrections.`
            : item.effectiveStage === "DONE"
              ? "The submitted work was accepted. Its evidence and review decision remain in submission history."
              : changesRequested
                ? canSubmit
                  ? `Next: address the reviewer’s feedback, update the relevant outputs, then resubmit to ${reviewerName}.`
                  : "Next: the assignees address your feedback and resubmit the corrected work."
                : canSubmit
                  ? `Next: complete the requirements and expected outputs, then submit to ${reviewerName}.`
                  : "Next: the parent task’s assignees complete this checklist and submit its outputs for review.",
        )}
      </p>
      {preparing && latest?.outcome === "ACCEPTED" && (
        <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          This work has been reopened. Its earlier acceptance and evidence
          remain in submission history.{" "}
          <Link
            className="underline"
            href={`/projects/${item.projectId}/tasks/${item.taskId}?section=discussion`}
          >
            Read the reopening reason in task activity →
          </Link>
        </p>
      )}
      {changesRequested && latest?.decisionReason && (
        <p className="mb-3 whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <strong>Reviewer feedback:</strong>{" "}
          {normalizeText(latest.decisionReason)}
        </p>
      )}
      {changesRequested && correctionFiles !== "unknown" && (
        <p className="mb-3 text-sm text-slate-600">
          {correctionFiles === "unchanged"
            ? "The uploaded files are unchanged from the returned submission. Update the relevant files before resubmitting."
            : "Files have changed since this submission was returned. Check the reviewer’s feedback before resubmitting."}
        </p>
      )}
      {preparing && (
        <p className="text-sm text-slate-700">
          {decodeDisplayText(
            !summary
              ? "Checking deliverables…"
              : summary.documents === null
                ? "Deliverable requirements unavailable"
                : summary.documents === 0
                  ? "No file outputs defined for this checklist."
                  : `${uploadedDeliverables} of ${summary.documents} ${summary.documents === 1 ? "output" : "outputs"} uploaded${uncheckedDeliverables ? ` · ${uncheckedDeliverables} could not be checked` : ""}`,
          )}
        </p>
      )}
      {tab !== "Expected outputs" && (
        <p className="mt-2 text-xs text-slate-500">
          Upload and review deliverables in Expected outputs.
        </p>
      )}
      <ChecklistActions
        item={item}
        draft={workflowDraft}
        onDraftChange={(patch) =>
          setWorkflowDraft((previous) => ({
            ...previous,
            ...patch,
          }))
        }
        resubmitting={changesRequested}
        missingDeliverables={preparing ? missingDeliverables : 0}
        preferDeliverables={preferDeliverables}
        deliverablesAction={
          tab !== "Expected outputs" &&
          preparing &&
          summary?.documents !== 0 && (
            <Button
              variant={preferDeliverables ? "primary" : "secondary"}
              onClick={() => setTab("Expected outputs")}
            >
              {preferDeliverables
                ? changesRequested && missingDeliverables === 0
                  ? "Review and update files"
                  : "Add missing files"
                : "View expected outputs"}
            </Button>
          )
        }
      />
    </section>
  );
}
