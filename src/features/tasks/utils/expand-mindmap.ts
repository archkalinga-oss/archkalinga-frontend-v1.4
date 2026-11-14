type TaskBranch = {
  children: { id: string }[];
  checklist: { id: string; linkedChildTaskId: string | null }[];
};

/** Discover deeper tasks from both subtasks and checklist branches, once per task. */
export async function expandMindmap(
  projectId: string,
  taskIds: string[],
  load: (taskId: string) => Promise<TaskBranch>,
  signal: AbortSignal,
) {
  const expanded = new Set([`project:${projectId}`]);
  const seen = new Set<string>();
  const failed: string[] = [];
  const queue = [...taskIds];
  while (queue.length && !signal.aborted) {
    const batch: string[] = [];
    while (queue.length && batch.length < 4) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      seen.add(id);
      batch.push(id);
    }
    await Promise.all(
      batch.map(async (id) => {
        expanded.add(`task:${id}`);
        try {
          const task = await load(id);
          if (signal.aborted) return;
          queue.push(...task.children.map((child) => child.id));
          for (const item of task.checklist) {
            expanded.add(`checklist:${item.id}`);
            if (item.linkedChildTaskId) queue.push(item.linkedChildTaskId);
          }
        } catch {
          if (!signal.aborted) failed.push(id);
        }
      }),
    );
  }
  return { expanded, failed };
}
