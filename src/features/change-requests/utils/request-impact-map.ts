type ImpactNode = { id: string; kind: string; title: string | null };

export async function resolveImpactNodes(
  nodes: { id: string; kind: string; title?: string | null }[],
  loadTaskTitle: (id: string) => Promise<string>,
): Promise<ImpactNode[]> {
  return Promise.all(
    nodes.map(async (node) => {
      const normalized = {
        ...node,
        kind: node.kind.toLowerCase(),
        title: node.title ?? null,
      };
      if (normalized.kind !== "task" || normalized.title) return normalized;
      try {
        return { ...normalized, title: await loadTaskTitle(node.id) };
      } catch {
        // A restricted/deleted task must not hide the rest of the impact map.
        return normalized;
      }
    }),
  );
}
