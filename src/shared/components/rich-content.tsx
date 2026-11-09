"use client";
import { lazy, Suspense, type ReactNode } from "react";
import {
  canEditRichValue,
  taskDescriptionPayload,
  parseRichValue,
  richPlainText,
  type RichNode,
} from "./rich-value";
const Editor = lazy(() => import("./rich-text-editor"));
function renderNode(node: RichNode, key: number): ReactNode {
  const content = node.content?.map(renderNode);
  switch (node.type) {
    case "doc":
      return content;
    case "text": {
      let text: ReactNode = node.text;
      for (const mark of node.marks ?? [])
        text = mark.type === "bold" ? <strong>{text}</strong> : <em>{text}</em>;
      return <span key={key}>{text}</span>;
    }
    case "paragraph":
      return <p key={key}>{content}</p>;
    case "bulletList":
      return <ul key={key}>{content}</ul>;
    case "orderedList":
      return <ol key={key}>{content}</ol>;
    case "listItem":
      return <li key={key}>{content}</li>;
    case "hardBreak":
      return <br key={key} />;
    case "blockquote":
      return <blockquote key={key}>{content}</blockquote>;
  }
}
export function RichContent({ value }: { value: unknown }) {
  if (!richPlainText(value).trim()) return null;
  const doc = parseRichValue(value);
  return (
    <div className="rich-content rich-content-read [outline-offset:-3px] [&_ul]:list-disc [&_ul]:pl-5.5 [&_ol]:list-decimal [&_ol]:pl-5.5 min-h-0 p-0 whitespace-pre-wrap wrap-anywhere">
      {doc ? renderNode(doc, 0) : richPlainText(value)}
    </div>
  );
}
export function RichContentField({
  value,
  onChange,
  label = "Description",
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
}) {
  if (!canEditRichValue(value)) {
    return (
      <div>
        <RichContent value={taskDescriptionPayload(value)} />
        <p className="muted text-[var(--muted)]">
          This description contains formatting this editor cannot change. It
          will be preserved when you save.
        </p>
      </div>
    );
  }
  return (
    <Suspense
      fallback={<p role="status">Loading {label.toLowerCase()} editor…</p>}
    >
      <Editor
        value={value}
        onChange={onChange}
        label={label}
        format="json"
        disabled={disabled}
      />
    </Suspense>
  );
}
