/** Sources remain summaries even when access rules hide their child link. */
export function isBranchedSource(item: {
  linkedChildTaskId?: string | null;
  progress?: unknown;
  capabilities?: { reason?: string | null }[];
}) {
  return Boolean(
    item.linkedChildTaskId ||
    item.progress ||
    item.capabilities?.some((cap) =>
      ["BRANCHED_SOURCE_NOT_EXECUTABLE", "BRANCHED_SOURCE_READ_ONLY"].includes(
        cap.reason ?? "",
      ),
    ),
  );
}
