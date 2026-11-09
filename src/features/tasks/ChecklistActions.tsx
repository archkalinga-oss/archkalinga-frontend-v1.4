"use client";
import { stageLabel } from "@/shared/lib/display-format";
import { Textarea } from "@/shared/ui/textarea";
import { SelectField } from "@/shared/ui/select-field";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { commandChecklist } from "./taskThunks";
import type { BoardTransition } from "./boards/board-transition";
import type { Checklist, ChecklistCommand } from "./taskTypes";
const labels = {
  MOVE: "Move",
  SUBMIT: "Submit for review",
  ACCEPT: "Accept and mark done",
  REJECT: "Request changes",
  WITHDRAW: "Withdraw submission",
  REOPEN: "Reopen for work",
  PLACE: "Reorder",
};
export type ChecklistActionDraft = {
  action?: ChecklistCommand["action"];
  actionRevision: number;
  note: string;
  target: string;
  retry?: { json: string; key: string };
};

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
}: {
  item: Checklist;
  initialTransition?: BoardTransition;
  onCompleted?: () => void;
  onCancel?: () => void;
  missingDeliverables?: number;
  preferDeliverables?: boolean;
  resubmitting?: boolean;
  deliverablesAction?: ReactNode;
  draft?: Partial<ChecklistActionDraft>;
  onDraftChange?: (patch: Partial<ChecklistActionDraft>) => void;
}) {
  const actionLabel = (value: ChecklistCommand["action"]) =>
    value === "SUBMIT" && resubmitting ? "Resubmit for review" : labels[value];
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.tasks.saving);
  const currentProject = useAppSelector((s) => s.projects.current);
  const statuses = currentProject?.statuses ?? [];
  const [localDraft, setLocalDraft] = useState<ChecklistActionDraft>({
    actionRevision: item.revision,
    action: initialTransition?.alternatives
      ? undefined
      : initialTransition?.action,
    note: "",
    target: initialTransition?.targetStatusId ?? "",
  });
  const currentDraft = { ...localDraft, ...draft };
  const { actionRevision, action, note, target } = currentDraft;
  function patchDraft(patch: Partial<ChecklistActionDraft>) {
    setLocalDraft((previous) => ({ ...previous, ...patch }));
    onDraftChange?.(patch);
  }
  const setActionRevision = (value: number) =>
    patchDraft({ actionRevision: value });
  const setAction = (value: ChecklistCommand["action"] | undefined) =>
    patchDraft({ action: value });
  const setNote = (value: string) => patchDraft({ note: value });
  const setTarget = (value: string) => patchDraft({ target: value });
  const canSubmit = item.capabilities.some(
    (cap) => cap.action === action && cap.allowed,
  );
  const busy = useRef(false);
  async function submit() {
    if (
      !action ||
      busy.current ||
      !canSubmit ||
      saving ||
      (action === "REJECT" && !note.trim())
    )
      return;
    const body: ChecklistCommand = {
      action,
      expectedRevision: actionRevision,
      idempotencyKey: "",
      ...(note ? { note } : {}),
      ...(target ? { targetStatusId: target } : {}),
    };
    await execute(body);
  }
  async function execute(body: ChecklistCommand) {
    if (busy.current || saving) return;
    busy.current = true;
    const json = JSON.stringify(body);
    const retry =
      currentDraft.retry?.json === json
        ? currentDraft.retry
        : { json, key: crypto.randomUUID() };
    patchDraft({ retry });
    body.idempotencyKey = retry.key;
    try {
      await dispatch(
        commandChecklist({
          projectId: item.projectId,
          taskId: item.taskId,
          itemId: item.id,
          body,
        }),
      ).unwrap();
      patchDraft({ action: undefined, note: "", target: "", retry: undefined });
      onCompleted?.();
    } catch {
      /* Keep intent for an unchanged-key retry. */
    } finally {
      busy.current = false;
    }
  }
  if (item.linkedChildTaskId)
    return (
      <Link
        href={`/projects/${item.projectId}/tasks/${item.linkedChildTaskId}`}
      >
        Continue in linked child task →
      </Link>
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
                <strong className="block">{labels[value]}</strong>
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
                    ariaLabel={`Actions for ${item.title}`}
                  >
                    {allowed
                      .filter((c) => c !== primary && c.action !== "REJECT")
                      .map((cap) => (
                        <ActionMenuItem
                          key={cap.action}
                          disabled={saving}
                          onClick={() => choose(cap.action)}
                        >
                          {labels[cap.action]}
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
            {actionLabel(action)}: {item.title}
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
                    ? "Return accepted work to In progress. The earlier acceptance and evidence remain in history."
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
              {missingDeliverables > 0
                ? `${missingDeliverables} ${missingDeliverables === 1 ? "deliverable has" : "deliverables have"} no file. The reviewer will see which files were missing when you submitted.`
                : "Submitting captures the current output files as evidence. Later uploads will not change this submission."}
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
                    : "Note (optional)"}
            <Textarea
              required={action === "REJECT"}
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
          <div className="actions flex [gap:8px] flex-wrap [margin-top:15px]">
            <Button
              variant="secondary"
              type="button"
              disabled={saving}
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
                saving || !canSubmit || (action === "REJECT" && !note.trim())
              }
            >
              {action === "SUBMIT"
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
