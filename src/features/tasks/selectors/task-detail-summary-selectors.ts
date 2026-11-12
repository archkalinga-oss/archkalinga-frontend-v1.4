export const taskDetailSummaryKey = (taskId: string, itemId?: string) =>
  `${taskId}:${itemId ?? "task"}`;
