/** Current route inputs for refreshing a user-scoped live subscription. */
export type LiveContext = {
  workspaceId?: string;
  projectId?: string;
  taskId?: string;
  requestId?: string;
  view?: string;
  runId?: string;
};
