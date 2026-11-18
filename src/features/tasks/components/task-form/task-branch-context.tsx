"use client";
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
        Source checklist: {source?.title ?? "Loading checklist…"}. Work in the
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
  const start =
    parent?.manualStartDate ??
    (summary?.schedule?.status === "READY"
      ? summary.schedule.earlyStartDate
      : undefined);
  const finish =
    parent?.manualFinishDate ??
    (summary?.schedule?.status === "READY"
      ? summary.schedule.earlyFinishDate
      : undefined);
  return (
    <>
      <Link href={`/projects/${projectId}/tasks/${taskId}`}>
        Parent task: {parent?.title ?? "Loading parent task…"}
      </Link>
      <p>
        Permitted parent window: {start ?? "start boundary unavailable"} –{" "}
        {finish ?? "finish boundary unavailable"}. Manual boundaries take
        precedence over the current calculated dates. Dates are checked against
        the project’s working calendar when you save.
      </p>
    </>
  );
}
