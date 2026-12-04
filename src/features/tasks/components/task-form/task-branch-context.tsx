"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { useTaskDetailSummary } from "../../hooks/task-detail/use-task-detail-summary";
import { loadTask } from "../../thunks/task-thunks";
export function TaskBranchContext({
  projectId,
  checklistId,
  parentId,
}: {
  projectId: string;
  checklistId: string;
  parentId?: string | null;
}) {
  const source = useAppSelector((s) => s.tasks.checklists[checklistId]);
  const ownerId = parentId ?? source?.taskId;
  return (
    <aside className="rounded border bg-slate-50 p-3 text-sm">
      <p>
        Source checklist:{" "}
        {decodeDisplayText(source?.title ?? "Loading checklist…")}. Work in the
        child task stays linked to this checklist.
      </p>
      {ownerId ? (
        <ParentWindow projectId={projectId} taskId={ownerId} />
      ) : (
        <p>
          Parent dates could not be loaded. Dates will be checked when you save.
        </p>
      )}
      <p>
        New branches start with blank metadata and need their own checklist
        work.
      </p>
    </aside>
  );
}
function ParentWindow({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const parent = useAppSelector((s) => s.tasks.entities[taskId]);
  const summary = useTaskDetailSummary(projectId, taskId);
  useEffect(() => {
    const request = dispatch(loadTask({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId]);
  const start = parent?.manualStartDate;
  const finish = parent?.manualFinishDate;
  const calculated =
    summary?.schedule?.status === "READY" ? summary.schedule : undefined;
  return (
    <>
      <Link href={`/projects/${projectId}/tasks/${taskId}`}>
        Parent task:{" "}
        {decodeDisplayText(parent?.title ?? "Loading parent task…")}
      </Link>
      <p>
        Parent date constraints: {decodeDisplayText(start ?? "no fixed start")}{" "}
        – {decodeDisplayText(finish ?? "no fixed finish")}. Only explicit manual
        dates constrain child work. Calculated dates expand or shrink with
        descendants.
        {decodeDisplayText(
          calculated &&
            ` Current calculated dates: ${calculated.earlyStartDate} – ${calculated.earlyFinishDate}.`,
        )}
      </p>
    </>
  );
}
