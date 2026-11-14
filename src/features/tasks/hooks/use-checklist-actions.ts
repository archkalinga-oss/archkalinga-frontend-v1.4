"use client";
import type { ChecklistCommand } from "@/features/tasks/interfaces/task-types";
import { commandChecklist } from "@/features/tasks/thunks/task-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRef, useState } from "react";

import type {
  ChecklistActionDraft,
  ChecklistActionsProps,
} from "../interfaces/checklist-action";
export function useChecklistActions({
  item,
  initialTransition,
  draft,
  onDraftChange,
  onCompleted,
}: ChecklistActionsProps) {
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
      (["REJECT", "REOPEN"].includes(action) && !note.trim())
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
  return {
    saving,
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
  };
}
