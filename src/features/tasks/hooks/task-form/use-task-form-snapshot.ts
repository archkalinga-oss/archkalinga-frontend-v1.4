"use client";
import { useAppDispatch } from "@/store/hooks";
import { useEffect, useState } from "react";
import type { TaskFormSnapshot } from "../../api/task-form-adapter";
import { loadTask, loadTaskForm } from "../../thunks/task-thunks";

type SnapshotState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; snapshot?: TaskFormSnapshot };
/** Used inside a resource-keyed loader. Background projection updates never reinitialize a draft. */
export function useTaskFormSnapshot(projectId: string, taskId?: string) {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<SnapshotState>(() =>
    taskId ? { status: "loading" } : { status: "ready" },
  );
  useEffect(() => {
    if (!taskId) return;
    let active = true;
    const request = dispatch(loadTaskForm({ projectId, taskId }));
    const detail = dispatch(loadTask({ projectId, taskId }));
    Promise.all([request.unwrap(), detail.unwrap()])
      .then(([snapshot]) => {
        if (active) setState({ status: "ready", snapshot });
      })
      .catch((failure) => {
        if (active)
          setState({
            status: "error",
            message: failure.message ?? "Cannot load this task form.",
          });
      });
    return () => {
      active = false;
      request.abort();
      detail.abort();
    };
  }, [dispatch, projectId, taskId]);
  return state;
}
