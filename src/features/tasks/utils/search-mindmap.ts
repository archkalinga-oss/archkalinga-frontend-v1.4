import type { MindmapItem } from "./mindmap-tree";

type Tree = {
  items: MindmapItem[];
  links: { source: string; target: string }[];
};
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();

/** Search the full tree, retaining the actual checklist-to-branch ancestry. */
export function searchMindmap(tree: Tree, query: string) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const parents = new Map(tree.links.map((link) => [link.target, link.source]));
  const items = new Map(tree.items.map((item) => [item.id, item]));
  return tree.items
    .filter(
      (item) =>
        item.kind !== "project" &&
        terms.every((term) => normalize(item.title).includes(term)),
    )
    .map((item) => {
      const path: MindmapItem[] = [];
      const seen = new Set<string>();
      let ancestor: MindmapItem | undefined = item;
      while (ancestor && !seen.has(ancestor.id)) {
        seen.add(ancestor.id);
        path.unshift(ancestor);
        ancestor = items.get(parents.get(ancestor.id) ?? "");
      }
      return { item, path };
    });
}
