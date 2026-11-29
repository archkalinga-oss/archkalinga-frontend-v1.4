"use client";
import { isBranchedSource } from "@/features/tasks/utils/branched-source";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import type { TaskSummary } from "@/features/tasks/interfaces/task-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRef, useState } from "react";
import { updateScheduleInputs } from "../thunks/schedule-thunks";
type ScheduleInputEditorProps = {
  task: Pick<
    TaskSummary,
    | "id"
    | "title"
    | "revision"
    | "durationDays"
    | "earliestStartDate"
    | "manualStartDate"
    | "manualFinishDate"
  >;
  kind?: "task" | "checklist";
  projectId: string;
  onClose: () => void;
};
export function ScheduleInputEditor(props: ScheduleInputEditorProps) {
  return (
    <ScheduleInputSession
      key={`${props.projectId}:${props.kind ?? "task"}:${props.task.id}`}
      {...props}
    />
  );
}
function ScheduleInputSession({
  task,
  projectId,
  onClose,
  kind = "task",
}: ScheduleInputEditorProps) {
  const [expectedRevision] = useState(task.revision);
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.scheduling);
  const checklist = useAppSelector((s) => s.tasks.checklists[task.id]);
  const [duration, setDuration] = useState(task.durationDays ?? "");
  const [start, setStart] = useState(task.earliestStartDate ?? "");
  const [manualStart, setManualStart] = useState(task.manualStartDate ?? "");
  const [manualFinish, setManualFinish] = useState(task.manualFinishDate ?? "");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const retry = useRef<{
    json: string;
    key: string;
  }>(undefined);
  if (kind === "checklist" && checklist && isBranchedSource(checklist))
    return (
      <p>
        This checklist summarizes linked child work. Edit schedule inputs on its
        executable descendants.
      </p>
    );
  return (
    <form
      className="stack grid [gap:18px] panel bg-white [border:1px_solid_var(--border)] [border-radius:12px] [padding:28px] [margin:22px_0] [@media(max-width:760px)]:[padding:20px]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (saving || !expectedRevision) return;
        const body = {
          durationDays: Number(duration),
          earliestStartDate: start || null,
          manualStartDate: manualStart || null,
          manualFinishDate: manualFinish || null,
          expectedRevision,
          idempotencyKey: "",
          reason,
        };
        const json = JSON.stringify(body);
        if (retry.current?.json !== json)
          retry.current = { json, key: crypto.randomUUID() };
        body.idempotencyKey = retry.current.key;
        setSaving(true);
        try {
          await dispatch(
            updateScheduleInputs({ projectId, id: task.id, body, kind }),
          ).unwrap();
          onClose();
        } catch {
          /* Retain input and retry identity. */
        } finally {
          setSaving(false);
        }
      }}
    >
      <h3>Edit schedule inputs</h3>
      <div className="fields grid [grid-template-columns:1fr_1fr] [gap:20px] [&_small]:block [&_small]:[color:var(--muted)] [&_small]:[margin-bottom:8px] [@media(max-width:760px)]:[grid-template-columns:1fr]">
        <label>
          Duration in days
          <Input
            required
            type="number"
            min="1"
            max="10000"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </label>
        <label>
          Earliest start
          <Input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
      </div>
      <Collapsible className="rounded-lg border border-slate-200 p-3">
        <CollapsibleTrigger className="cursor-pointer text-xs text-slate-500">
          Manual date constraints
        </CollapsibleTrigger>
        <CollapsibleContent keepMounted>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-xs">
              Manual start
              <Input
                type="date"
                value={manualStart}
                onChange={(e) => setManualStart(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-xs">
              Manual finish
              <Input
                type="date"
                value={manualFinish}
                onChange={(e) => setManualFinish(e.target.value)}
              />
            </label>
          </div>
        </CollapsibleContent>
      </Collapsible>
      <label>
        Reason
        <Textarea
          required
          maxLength={2000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      {state.error && (
        <p
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
          role="alert"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest schedule. Please try again.",
          )}
        </p>
      )}
      <div className="actions flex [gap:8px] flex-wrap [margin-top:15px]">
        <Button
          variant="secondary"
          type="button"
          disabled={saving}
          onClick={onClose}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
          disabled={saving}
        >
          Save and recalculate
        </Button>
      </div>
    </form>
  );
}
