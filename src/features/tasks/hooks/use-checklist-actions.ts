"use client";
import type { ChecklistCommand } from "@/features/tasks/interfaces/task-types";
import { commandChecklist } from "@/features/tasks/thunks/task-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useRef, useState } from "react";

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
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const sharedSaving = useAppSelector((s) => s.tasks.saving);
  const [pending, setPending] = useState(false);
  const saving = sharedSaving || pending;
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
  const uncertain = !!currentDraft.retry?.uncertain;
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
      (!canSubmit && !uncertain) ||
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
    setPending(true);
    if (currentDraft.retry?.uncertain)
      body = JSON.parse(currentDraft.retry.json);
    const json = JSON.stringify(body);
    const retry =
      currentDraft.retry?.json === json
        ? currentDraft.retry
        : { json, key: crypto.randomUUID() };
    // Once sent, a remounted form must resolve this intent before creating another.
    patchDraft({
      retry: { ...retry, uncertain: true },
      action: body.action,
      actionRevision: body.expectedRevision,
      note: body.note ?? "",
      target: body.targetStatusId ?? "",
    });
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
      // A refresh or route change may have replaced this action form meanwhile.
      if (!mounted.current) return;
      patchDraft({ action: undefined, note: "", target: "", retry: undefined });
      onCompleted?.();
    } catch (failure) {
      if (mounted.current) {
        const code =
          typeof failure === "object" && failure && "code" in failure
            ? String(failure.code)
            : "";
        patchDraft({
          retry: {
            ...retry,
            uncertain:
              !code || code === "UNCERTAIN" || code.startsWith("HTTP_5"),
          },
        });
      }
    } finally {
      busy.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return {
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
  };
}
