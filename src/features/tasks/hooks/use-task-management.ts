"use client";
import type { TaskSummary } from "@/features/tasks/interfaces/task-types";
import {
  changeTaskReportee,
  deleteTask,
  moveTask,
  removeTaskReportee,
  reopenTask,
} from "@/features/tasks/thunks/task-management-thunks";
import { loadAssignmentMembers } from "@/features/tasks/thunks/task-thunks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { FormEvent } from "react";
export function useTaskManagement(task: TaskSummary, projectId: string) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const state = useAppSelector((s) => s.tasks);
  const [action, setAction] = useState("");
  const [child, setChild] = useState(false);
  const [parent, setParent] = useState(task.parentTaskId ?? "");
  const [membership, setMembership] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const allowedItems = (state.taskChecklistIds[task.id] ?? [])
    .map((id) => state.checklists[id])
    .filter((item) =>
      item.capabilities.some((c) => c.action === "REOPEN" && c.allowed),
    );
  useEffect(() => {
    if (action === "reportee") {
      const pending = dispatch(loadAssignmentMembers(projectId));
      return () => pending.abort();
    }
  }, [dispatch, projectId, action]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!task.revision || state.saving) return;
    const form = new FormData(e.currentTarget);
    if (action === "reopen" && !String(form.get("reason") ?? "").trim()) return;
    try {
      if (action === "move")
        await dispatch(
          moveTask({
            projectId,
            id: task.id,
            body: {
              parentTaskId: parent || null,
              rank: Number(form.get("rank")),
              expectedRevision: task.revision,
            },
          }),
        ).unwrap();
      else if (action === "reportee")
        await dispatch(
          changeTaskReportee({
            projectId,
            taskId: task.id,
            body: {
              membershipId: membership,
              expectedRevision: task.revision,
              idempotencyKey: retryKey({
                action,
                projectId,
                taskId: task.id,
                revision: task.revision,
                fields: Object.fromEntries(form),
                membership,
                parent,
                selected: selected.map((id) => ({
                  id,
                  revision: state.checklists[id].revision,
                })),
              }),
            },
          }),
        ).unwrap();
      else if (action === "fallback")
        await dispatch(
          removeTaskReportee({
            projectId,
            id: task.id,
            expectedRevision: task.revision,
          }),
        ).unwrap();
      else if (action === "reopen")
        await dispatch(
          reopenTask({
            projectId,
            id: task.id,
            body: {
              idempotencyKey: retryKey({
                action,
                projectId,
                taskId: task.id,
                revision: task.revision,
                fields: Object.fromEntries(form),
                membership,
                parent,
                selected: selected.map((id) => ({
                  id,
                  revision: state.checklists[id].revision,
                })),
              }),
              note: String(form.get("reason") ?? "").trim(),
              items: selected.map((itemId) => ({
                itemId,
                expectedRevision: state.checklists[itemId].revision,
              })),
            },
          }),
        ).unwrap();
      else if (action === "delete") {
        await dispatch(
          deleteTask({
            projectId,
            id: task.id,
            expectedRevision: task.revision,
          }),
        ).unwrap();
        router.push(`/projects/${projectId}/tasks`);
      }
      setAction("");
    } catch {
      /* Preserve action values and show the slice error. */
    }
  };
  return {
    state,
    action,
    setAction,
    child,
    setChild,
    parent,
    setParent,
    membership,
    setMembership,
    selected,
    setSelected,
    allowedItems,
    submit,
  };
}
