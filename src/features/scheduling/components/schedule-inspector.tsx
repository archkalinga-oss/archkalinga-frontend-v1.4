"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { displayDate } from "@/shared/lib/display-format";
import { userMessage } from "@/shared/lib/user-message";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { loadScheduleItem } from "../thunks/schedule-thunks";
import { ScheduleFields } from "./schedule-fields";
export function ScheduleInspector({
  projectId,
  target,
  runId,
  onClose,
}: {
  projectId: string;
  target: { id: string; kind: "task" | "checklist"; taskId?: string };
  runId?: string;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const item = useAppSelector((s) => s.scheduling.inspected);
  const version = useAppSelector(
    (s) =>
      `${s.scheduling.version}:${s.projects.current?.currentScheduleRunId ?? ""}`,
  );
  const error = useAppSelector((s) => s.scheduling.error);
  useEffect(() => {
    const pending = dispatch(
      loadScheduleItem({ projectId, id: target.id, kind: target.kind, runId }),
    );
    return () => pending.abort();
  }, [dispatch, projectId, target.id, target.kind, runId, version]);
  return (
    <Modal
      open
      wide
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Schedule explanation"
    >
      <div className="grid gap-4">
        {error && (
          <div
            role="alert"
            className="grid justify-items-start gap-2 text-red-700"
          >
            {userMessage(
              error,
              "We couldn’t load the latest schedule. Please try again.",
            )}
            <Button
              variant="secondary"
              onClick={() =>
                void dispatch(
                  loadScheduleItem({
                    projectId,
                    id: target.id,
                    kind: target.kind,
                    runId,
                  }),
                )
              }
            >
              Retry schedule details
            </Button>
          </div>
        )}
        {item?.status === "READY" ? (
          <>
            <div className="grid gap-4 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <p>Early start: {displayDate(item.earlyStartDate)}</p>
              <p>Early finish: {displayDate(item.earlyFinishDate)}</p>
              <p>Late start: {displayDate(item.lateStartDate)}</p>
              <p>Late finish: {displayDate(item.lateFinishDate)}</p>
              <p>Total float: {decodeDisplayText(item.totalFloat)} days</p>
              <p>Free float: {decodeDisplayText(item.freeFloat)} days</p>
              <p>Contains critical work: {item.critical ? "Yes" : "No"}</p>
            </div>
            {item.calendar && (
              <p className="text-sm text-slate-600">
                Working calendar · {decodeDisplayText(item.calendar.timezone)} ·{" "}
                {item.calendar.hoursPerDay} hours per day
              </p>
            )}
            <h3 className="text-sm">Driving inputs and constraints</h3>
            <ScheduleFields value={item.explanation} />
            {target.taskId && (
              <Link
                href={
                  target.kind === "checklist"
                    ? `/projects/${projectId}/tasks/${target.taskId}/checklists/${target.id}`
                    : `/projects/${projectId}/tasks/${target.taskId}`
                }
                className="text-sm text-blue-600"
              >
                Open work details and schedule inputs →
              </Link>
            )}
          </>
        ) : item ? (
          <p>
            {item.status === "NOT_CALCULATED"
              ? "The project schedule has not been calculated yet."
              : "This work is not included in the selected schedule run."}
          </p>
        ) : !error ? (
          <p role="status">Loading schedule details…</p>
        ) : null}
      </div>
    </Modal>
  );
}
