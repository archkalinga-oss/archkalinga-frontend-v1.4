import type { JsonValue as ApiJsonValue } from "@/shared/api/schema";

/** Safe editor subset; backend documents can contain additional node types. */
export type RichNode = {
  type:
    | "doc"
    | "paragraph"
    | "text"
    | "bulletList"
    | "orderedList"
    | "listItem"
    | "hardBreak"
    | "blockquote";
  text?: string;
  content?: RichNode[];
  marks?: { type: "bold" | "italic" }[];
};
const types = new Set([
  "doc",
  "paragraph",
  "text",
  "bulletList",
  "orderedList",
  "listItem",
  "hardBreak",
  "blockquote",
]);
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function node(
  value: unknown,
  depth = 0,
  budget = { remaining: 10000 },
): RichNode | undefined {
  if (
    !record(value) ||
    depth > 30 ||
    --budget.remaining < 0 ||
    typeof value.type !== "string" ||
    !types.has(value.type)
  )
    return;
  const type = value.type as RichNode["type"];
  if (type === "text" && typeof value.text !== "string") return;
  if (type !== "text" && value.text !== undefined) return;
  const result: RichNode = { type };
  if (type === "text") result.text = value.text as string;
  if (value.marks !== undefined) {
    if (!Array.isArray(value.marks)) return;
    if (type !== "text" || value.marks.length > 2) return;
    result.marks = [];
    for (const mark of value.marks) {
      if (!record(mark) || (mark.type !== "bold" && mark.type !== "italic"))
        return;
      result.marks.push({ type: mark.type });
    }
  }
  if (value.content !== undefined) {
    if (
      !Array.isArray(value.content) ||
      type === "text" ||
      type === "hardBreak"
    )
      return;
    result.content = [];
    for (const child of value.content) {
      const parsed = node(child, depth + 1, budget);
      if (!parsed || parsed.type === "doc") return;
      result.content.push(parsed);
    }
  }
  const allowedChildren: Record<RichNode["type"], string[]> = {
    doc: ["paragraph", "bulletList", "orderedList", "blockquote"],
    paragraph: ["text", "hardBreak"],
    text: [],
    hardBreak: [],
    bulletList: ["listItem"],
    orderedList: ["listItem"],
    listItem: ["paragraph", "bulletList", "orderedList", "blockquote"],
    blockquote: ["paragraph", "bulletList", "orderedList", "blockquote"],
  };
  if (
    result.content?.some((child) => !allowedChildren[type].includes(child.type))
  )
    return;
  // Attributes are deliberately discarded: no URLs, HTML, styles or event handlers.
  return result;
}
export function parseRichValue(value: unknown): RichNode | undefined {
  if (record(value)) {
    const doc = node(value);
    return doc?.type === "doc" ? doc : undefined;
  }
  if (typeof value !== "string" || !value.startsWith("{")) return;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !record(parsed) ||
      parsed.format !== "archkalinga.richtext" ||
      parsed.version !== 1
    )
      return;
    const doc = node(parsed.doc);
    return doc?.type === "doc" ? doc : undefined;
  } catch {
    return;
  }
}
export function richDocument(value: string): RichNode {
  return (
    parseRichValue(value) ?? {
      type: "doc",
      content: value.split("\n").map((text) => ({
        type: "paragraph",
        content: text ? [{ type: "text", text }] : [],
      })),
    }
  );
}
export function serializeRichValue(value: unknown): string {
  const doc = node(value);
  if (!doc || doc.type !== "doc")
    throw new Error("Unsupported rich text content.");
  return richPlainText(doc).trim()
    ? JSON.stringify({ format: "archkalinga.richtext", version: 1, doc })
    : "";
}
export function richPlainText(value: unknown): string {
  const doc = typeof value === "string" ? parseRichValue(value) : value;
  if (!doc) return typeof value === "string" ? value : "";
  if (!record(doc)) return "";
  if (doc.type === "text") return typeof doc.text === "string" ? doc.text : "";
  if (doc.type === "hardBreak") return "\n";
  return (Array.isArray(doc.content) ? doc.content : [])
    .map(richPlainText)
    .join(
      ["doc", "bulletList", "orderedList", "blockquote"].includes(
        String(doc.type),
      )
        ? "\n"
        : "",
    );
}

export type TaskRichDescription = {
  type: "doc";
  content: ApiJsonValue[];
  attrs?: { [key: string]: ApiJsonValue };
};
/** Keep the original document intact while adapting the string-based editor. */
export function richEditorValue(value: string | TaskRichDescription): string {
  return typeof value === "string"
    ? value
    : JSON.stringify({
        format: "archkalinga.richtext",
        version: 1,
        doc: value,
      });
}
export function taskDescriptionPayload(
  value: string,
): string | TaskRichDescription {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      record(parsed) &&
      parsed.format === "archkalinga.richtext" &&
      parsed.version === 1 &&
      record(parsed.doc) &&
      parsed.doc.type === "doc" &&
      Array.isArray(parsed.doc.content)
    )
      return parsed.doc as TaskRichDescription;
  } catch {
    /* Plain descriptions are valid. */
  }
  return value;
}
/** Prevent unsupported nodes or meaningful attributes from disappearing on edit. */
export function canEditRichValue(value: string): boolean {
  const original = taskDescriptionPayload(value);
  if (typeof original === "string") return true;
  const supported = parseRichValue(original);
  return (
    supported !== undefined &&
    JSON.stringify(supported) === JSON.stringify(original)
  );
}
