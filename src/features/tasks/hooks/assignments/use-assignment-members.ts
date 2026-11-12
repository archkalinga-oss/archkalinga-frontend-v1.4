"use client";
import {
  assignmentScope,
  loadAssignmentRequests,
} from "@/features/tasks/thunks/assignment-thunks";
import { loadAssignmentMembers } from "@/features/tasks/thunks/task-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";
export function useAssignmentMembers(projectId: string) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tasks);
  useEffect(() => {
    const pending = dispatch(loadAssignmentMembers(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, state.version]);
  return {
    data: state.members?.items,
    isPending: !state.members,
    isError: !!state.memberError,
  };
}
export function useAssignmentRequests(
  projectId: string,
  taskId?: string,
  enabled = true,
) {
  const dispatch = useAppDispatch();
  const version = useAppSelector((s) => s.tasks.version);
  const notificationRead = useAppSelector(
    (s) => s.collaboration.notificationRequest,
  );
  const list = useAppSelector(
    (s) => s.assignments.requests[assignmentScope({ projectId, taskId })],
  );
  useEffect(() => {
    if (!enabled) return;
    void dispatch(loadAssignmentRequests({ projectId, taskId }));
  }, [dispatch, projectId, taskId, version, enabled, notificationRead]);
  return list;
}
