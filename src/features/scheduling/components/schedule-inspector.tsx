"use client";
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
  const error = useAppSelector((s) => s.scheduling.error);
  useEffect(() => {
    const pending = dispatch(
      loadScheduleItem({ projectId, id: target.id, kind: target.kind, runId }),
    );
    return () => pending.abort();
  }, [dispatch, projectId, target.id, target.kind, runId]);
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
          <p role="alert" className="text-red-700">
            {userMessage(
              error,
              "We couldn’t load the latest schedule. Please try again.",
            )}
          </p>
        )}
        {item ? (
          <>
            <div className="grid gap-4 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <p>Early start: {item.earlyStartDate}</p>
              <p>Early finish: {item.earlyFinishDate}</p>
              <p>Late start: {item.lateStartDate}</p>
              <p>Late finish: {item.lateFinishDate}</p>
              <p>Total float: {item.totalFloat} days</p>
              <p>Free float: {item.freeFloat} days</p>
              <p>Critical path: {item.critical ? "Yes" : "No"}</p>
            </div>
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
        ) : item === null ? (
          <p>No computed schedule record is available for this item.</p>
        ) : (
          <p role="status">Loading schedule details…</p>
        )}
      </div>
    </Modal>
  );
}
