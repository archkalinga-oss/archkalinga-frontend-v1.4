"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { isBranchedSource } from "../utils/branched-source";
import { stageLabel } from "@/shared/lib/display-format";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { Textarea } from "@/shared/ui/textarea";
import Link from "next/link";
import { checklistActionLabels as labels } from "../constants/checklist-actions";
import { useChecklistActions } from "../hooks/use-checklist-actions";
import type { ChecklistActionsProps } from "../interfaces/checklist-action";
import type { ChecklistCommand } from "../interfaces/task-types";
export type { ChecklistActionDraft } from "../interfaces/checklist-action";
export function ChecklistActions({
  item,
  initialTransition,
  onCompleted,
  onCancel,
  missingDeliverables = 0,
  preferDeliverables = false,
  resubmitting = false,
  deliverablesAction,
  draft,
  onDraftChange,
}: ChecklistActionsProps) {
  const actionLabel = (value: ChecklistCommand["action"]) =>
    value === "SUBMIT" && resubmitting ? "Resubmit for review" : labels[value];
  const {
    saving,
    uncertain,
    statuses,
    action,
    note,
    target,
    setActionRevision,
    setAction,
    setNote,
    setTarget,
    canSubmit,
    submit,
    execute,
  } = useChecklistActions({
    item,
    initialTransition,
    draft,
    onDraftChange,
    onCompleted,
  });
  if (isBranchedSource(item))
    return item.linkedChildTaskId ? (
      <Link
        href={`/projects/${item.projectId}/tasks/${item.linkedChildTaskId}`}
      >
        Continue in linked child task →
      </Link>
    ) : (
      <p>This checklist summarizes linked child work and is read-only.</p>
    );
  return (
    <>
      {initialTransition?.alternatives && !action && (
        <div className="grid gap-3">
          <p className="text-sm text-slate-600">
            You can act as both assignee and reviewer. Choose the handoff you
            intend; each records a different outcome.
          </p>
          {initialTransition.alternatives.map((value) => (
            <Button
              key={value}
              variant="secondary"
              className="h-auto justify-start whitespace-normal text-left"
              onClick={() => setAction(value)}
            >
              <span>
                <strong className="block">
                  {decodeDisplayText(labels[value])}
                </strong>
                <span className="text-xs font-normal">
                  {value === "REJECT"
                    ? "As reviewer: return this submission for corrections."
                    : "As assignee: take back your own submission."}
                </span>
              </span>
            </Button>
          ))}
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      )}
      {!initialTransition && !action && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {deliverablesAction}
          {(() => {
            const allowed = item.capabilities.filter(
              (c) => c.allowed && c.action !== "PLACE",
            );
            const primary = (
              item.effectiveStage === "TODO"
                ? ["MOVE", "SUBMIT"]
                : ["ACCEPT", "SUBMIT", "REOPEN", "WITHDRAW", "MOVE"]
            )
              .map((a) => allowed.find((c) => c.action === a))
              .find(Boolean);
            const choose = (value: ChecklistCommand["action"]) => {
              if (value === "MOVE" && item.effectiveStage === "TODO") {
                const status = statuses.find(
                  (status) =>
                    status.active &&
                    status.canonical &&
                    status.stage === "IN_PROGRESS",
                );
                if (status) {
                  void execute({
                    action: "MOVE",
                    targetStatusId: status.id,
                    expectedRevision: item.revision,
                    idempotencyKey: "",
                  });
                  return;
                }
              }
              setActionRevision(item.revision);
              setAction(value);
              if (["MOVE", "REJECT", "WITHDRAW", "REOPEN"].includes(value))
                setTarget(
                  statuses.find(
                    (status) =>
                      status.active &&
                      status.canonical &&
                      status.stage === "IN_PROGRESS",
                  )?.id ?? "",
                );
            };
            return (
              <>
                {primary && (
                  <Button
                    variant={
                      preferDeliverables || primary.action === "REOPEN"
                        ? "secondary"
                        : "primary"
                    }
                    onClick={() => choose(primary.action)}
                    disabled={saving}
                  >
                    {primary.action === "SUBMIT" && missingDeliverables
                      ? "Submit anyway"
                      : primary.action === "MOVE" &&
                          item.effectiveStage === "TODO"
                        ? "Start work"
                        : actionLabel(primary.action)}
                  </Button>
                )}
                {allowed.some((c) => c.action === "REJECT") && (
                  <Button
                    variant="secondary"
                    disabled={saving}
                    onClick={() => choose("REJECT")}
                  >
                    Request changes
                  </Button>
                )}
                {allowed.filter((c) => c !== primary && c.action !== "REJECT")
                  .length > 0 && (
                  <ActionMenu
                    label="More actions"
                    compact
                    ariaLabel={decodeDisplayText(`Actions for ${item.title}`)}
                  >
                    {allowed
                      .filter((c) => c !== primary && c.action !== "REJECT")
                      .map((cap) => (
                        <ActionMenuItem
                          key={cap.action}
                          disabled={saving}
                          onClick={() => choose(cap.action)}
                        >
                          {normalizeText(labels[cap.action])}
                        </ActionMenuItem>
                      ))}
                  </ActionMenu>
                )}
                {!allowed.length && item.effectiveStage !== "DONE" && (
                  <p className="text-xs text-slate-500">
                    {item.capabilities.some(
                      (c) => c.reason === "ASSIGNEE_REQUIRED",
                    )
                      ? "Assign this task before submitting work for review."
                      : item.effectiveStage === "IN_REVIEW"
                        ? "The task’s reportee will review this submission."
                        : "The task’s assignees are responsible for this work."}
                  </p>
                )}
              </>
            );
          })()}
        </div>
      )}
      {action && (
        <form
          className="my-3 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <strong>
            {actionLabel(action)}: {decodeDisplayText(item.title)}
          </strong>
          {initialTransition?.alternatives && (
            <Button
              variant="ghost"
              className="justify-self-start"
              onClick={() => setAction(undefined)}
            >
              Choose a different handoff
            </Button>
          )}
          <p className="text-sm text-slate-600">
            {action === "REJECT"
              ? "Return the captured submission to the assignees with clear feedback. The review history will record that changes were requested."
              : action === "WITHDRAW"
                ? "Take this submission out of review so you can continue working. This records a withdrawal, not a reviewer decision."
                : action === "ACCEPT"
                  ? "Accept the captured submission and mark this checklist done. Its submitted evidence remains in history."
                  : action === "REOPEN"
                    ? "Explain why this work needs to reopen. It returns to In progress; the earlier acceptance and submitted evidence remain in history. After reopening, an accepted assignee can use Add child task to branch this checklist."
                    : action === "SUBMIT"
                      ? resubmitting
                        ? "Send the corrected work back to the reportee. The previous submission and requested corrections remain in history."
                        : "Hand this checklist to its reportee for review."
                      : "Choose the active column for this checklist."}
          </p>
          {!initialTransition &&
            ["MOVE", "WITHDRAW", "REJECT"].includes(action) && (
              <label>
                {action === "MOVE" ? "Move to column" : "Return work to"}
                <SelectField
                  disabled={saving || uncertain}
                  required
                  value={target}
                  onValueChange={(next) => setTarget(next)}
                  aria-label="Target status"
                  options={[
                    { value: "", label: "Select status" },
                    ...statuses
                      .filter(
                        (s) =>
                          s.active &&
                          ["TODO", "IN_PROGRESS"].includes(s.stage) &&
                          (action === "MOVE" ||
                            s.stage !== "TODO" ||
                            s.canonical),
                      )
                      .map((s) => ({
                        value: s.id,
                        label:
                          s.canonical && s.name === s.stage
                            ? stageLabel(s.stage)
                            : s.name,
                      })),
                  ]}
                />
              </label>
            )}
          {action === "SUBMIT" && (
            <p
              className={`rounded-md p-3 text-sm ${missingDeliverables > 0 ? "bg-amber-50 text-amber-900" : "bg-slate-50 text-slate-600"}`}
            >
              {decodeDisplayText(
                missingDeliverables > 0
                  ? `${missingDeliverables} ${missingDeliverables === 1 ? "deliverable has" : "deliverables have"} no file. The reviewer will see which files were missing when you submitted.`
                  : "Submitting captures the current output files as evidence. Later uploads will not change this submission.",
              )}
            </p>
          )}
          <label>
            {action === "REJECT"
              ? "What needs to change"
              : action === "WITHDRAW"
                ? "Withdrawal note (optional)"
                : action === "ACCEPT"
                  ? "Review note (optional)"
                  : action === "SUBMIT" && resubmitting
                    ? "Correction summary (optional)"
                    : action === "REOPEN"
                      ? "Reason for reopening"
                      : "Note (optional)"}
            <Textarea
              disabled={saving || uncertain}
              required={action === "REJECT" || action === "REOPEN"}
              maxLength={10000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {!canSubmit && (
            <p role="alert" className="text-sm text-rose-800">
              This action is no longer available for this checklist.
            </p>
          )}
          {uncertain && (
            <p role="alert">
              The save outcome is unconfirmed. Retry the original action before
              changing this request.
            </p>
          )}
          <div className="actions flex [gap:8px] flex-wrap [margin-top:15px]">
            <Button
              variant="secondary"
              type="button"
              disabled={saving || uncertain}
              onClick={() =>
                initialTransition && onCancel
                  ? onCancel()
                  : setAction(undefined)
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
              disabled={
                saving ||
                (!canSubmit && !uncertain) ||
                (["REJECT", "REOPEN"].includes(action) && !note.trim())
              }
            >
              {uncertain
                ? "Retry original action"
                : action === "SUBMIT"
                  ? missingDeliverables > 0
                    ? "Submit with missing files"
                    : actionLabel("SUBMIT")
                  : actionLabel(action)}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
