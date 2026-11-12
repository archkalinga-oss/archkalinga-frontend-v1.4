"use client";
import { taskDetailSummaryKey } from "@/features/tasks/selectors/task-detail-summary-selectors";
import { loadTaskDetailSummary } from "@/features/tasks/thunks/task-detail-summary-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectTaskDetailRefreshKey } from "@/store/refresh-selectors";
import { useEffect } from "react";
export function useTaskDetailSummary(
  projectId: string,
  taskId: string,
  itemId?: string,
) {
  const dispatch = useAppDispatch();
  const refreshKey = useAppSelector(selectTaskDetailRefreshKey);
  const summary = useAppSelector(
    (s) => s.detailFacts.entries[taskDetailSummaryKey(taskId, itemId)],
  );
  useEffect(() => {
    const request = dispatch(
      loadTaskDetailSummary({ projectId, taskId, itemId }),
    );
    return () => request.abort();
  }, [dispatch, projectId, taskId, itemId, refreshKey]);
  return summary;
}
