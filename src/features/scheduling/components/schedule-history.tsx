"use client";
import { decodeDisplayText, formatLabel } from "@/shared/lib/normalize-text";
import { ScheduleFields } from "./schedule-fields";
import { loadTask } from "@/features/tasks/thunks/task-thunks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import {
  loadScheduleOverrides,
  loadScheduleRun,
  loadScheduleRuns,
  restoreScheduleInputs,
} from "../thunks/schedule-thunks";
export function ScheduleHistory({ projectId }: { projectId: string }) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.scheduling);
  const [eventId, setEventId] = useState("");
  const tasks = useAppSelector((s) => s.tasks);
  const [runOffset, setRunOffset] = useState(0);
  const [overrideOffset, setOverrideOffset] = useState(0);
  const selectedEvent = state.settings?.overrides.find(
    (event) => event.id === eventId,
  );
  const revision = selectedEvent?.resourceId
    ? selectedEvent.resourceType === "TASK"
      ? tasks.entities[selectedEvent.resourceId]?.revision
      : tasks.checklists[selectedEvent.resourceId]?.revision
    : undefined;
  const [reason, setReason] = useState("");
  return (
    <div className="grid gap-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mt-0 text-base">Schedule runs</h2>
        <div className="overflow-auto">
          <Table className="w-full text-left">
            <TableHeader>
              <TableRow>
                <TableHead>Run</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Input revision</TableHead>
                <TableHead>Finished</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.settings?.runs.map((run) => (
                <TableRow key={run.id}>
                  <TableCell>
                    <a
                      href={`/projects/${projectId}?runId=${run.id}#timeline`}
                      className="text-blue-600"
                    >
                      {decodeDisplayText(run.id.slice(0, 8))}…
                    </a>
                  </TableCell>
                  <TableCell>
                    {decodeDisplayText(run.trigger)}
                    <Button
                      variant="ghost"
                      onClick={() =>
                        void dispatch(
                          loadScheduleRun({ projectId, runId: run.id }),
                        )
                      }
                    >
                      Inspect run
                    </Button>
                  </TableCell>
                  <TableCell>{run.inputRevision}</TableCell>
                  <TableCell>
                    {new Date(run.finishedAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {state.selectedRun && (
          <div className="my-4 rounded border border-slate-200 p-3 text-xs">
            <p>
              {formatLabel(state.selectedRun.status)} ·{" "}
              {decodeDisplayText(state.selectedRun.algorithmVersion)} · input
              revision {state.selectedRun.inputRevision}
            </p>
            <ScheduleFields
              value={{
                summary: state.selectedRun.summary,
                errors: state.selectedRun.errors,
              }}
            />
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Button
            variant="secondary"
            disabled={runOffset === 0}
            onClick={() => {
              const offset = Math.max(0, runOffset - 50);
              setRunOffset(offset);
              void dispatch(loadScheduleRuns({ projectId, offset }));
            }}
          >
            Previous runs
          </Button>
          <Button
            variant="secondary"
            disabled={(state.settings?.runs.length ?? 0) < 50}
            onClick={() => {
              const offset = runOffset + 50;
              setRunOffset(offset);
              void dispatch(loadScheduleRuns({ projectId, offset }));
            }}
          >
            More runs
          </Button>
        </div>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mt-0 text-base">Manual override history</h2>
        {state.settings?.overrides.map((event) => (
          <article
            key={event.id}
            className="flex items-center justify-between gap-3 border-t border-slate-100 py-3"
          >
            <div>
              <strong className="text-xs">
                {formatLabel(event.eventType)}
              </strong>
              <p className="text-xs text-slate-400">
                {decodeDisplayText(event.resourceType)} ·{" "}
                {new Date(event.createdAt).toLocaleString()}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setEventId(event.id);

                if (event.taskId)
                  void dispatch(loadTask({ projectId, taskId: event.taskId }));
              }}
            >
              Restore inputs
            </Button>
          </article>
        ))}
        {!state.settings?.overrides.length && (
          <p className="text-xs text-slate-500">No overrides returned.</p>
        )}
        <div className="mt-4 flex gap-2">
          <Button
            variant="secondary"
            disabled={overrideOffset === 0}
            onClick={() => {
              const offset = Math.max(0, overrideOffset - 50);
              setOverrideOffset(offset);
              void dispatch(loadScheduleOverrides({ projectId, offset }));
            }}
          >
            Previous overrides
          </Button>
          <Button
            variant="secondary"
            disabled={(state.settings?.overrides.length ?? 0) < 50}
            onClick={() => {
              const offset = overrideOffset + 50;
              setOverrideOffset(offset);
              void dispatch(loadScheduleOverrides({ projectId, offset }));
            }}
          >
            More overrides
          </Button>
        </div>
        {eventId && (
          <form
            className="mt-4 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void dispatch(
                restoreScheduleInputs({
                  projectId,
                  eventId,
                  body: {
                    expectedRevision: revision ?? 0,
                    reason,
                    idempotencyKey: retryKey({
                      projectId,
                      eventId,
                      revision,
                      reason,
                    }),
                  },
                }),
              );
            }}
          >
            <label className="grid gap-2 text-xs">
              Reason
              <Input
                required
                maxLength={1500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={state.saving || !revision}>
              Restore recorded inputs
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
