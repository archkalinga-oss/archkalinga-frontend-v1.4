"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { useEffect } from "react";
import { richDocument, serializeRichValue } from "./rich-value";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List } from "lucide-react";
import { Button } from "@/shared/ui/button";
// Preview retains HTML presentation; connected consumers explicitly use the safe JSON format.
export default function RichTextEditor({
  value,
  onChange,
  label = "Description",
  format = "html",
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  format?: "html" | "json";
  disabled?: boolean;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        link: false,
        underline: false,
        strike: false,
      }),
    ],
    content: format === "json" ? richDocument(value) : value,
    immediatelyRender: false,
    editable: !disabled,
    onUpdate: ({ editor }) =>
      onChange(
        format === "json"
          ? serializeRichValue(editor.getJSON())
          : editor.getHTML(),
      ),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": label,
        "aria-multiline": "true",
        class:
          "rich-content min-h-25 p-3 [outline-offset:-3px] [&_ul]:list-disc [&_ul]:pl-5.5 [&_ol]:list-decimal [&_ol]:pl-5.5",
      },
    },
  });
  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);
  useEffect(() => {
    if (
      editor &&
      format === "json" &&
      serializeRichValue(editor.getJSON()) !== value
    ) {
      editor.commands.setContent(richDocument(value), { emitUpdate: false });
    }
  }, [editor, format, value]);
  return (
    <div className="rich-editor border border-solid border-input rounded-md overflow-hidden bg-white bg-none">
      <div
        className="rich-toolbar flex border-b border-b-[#e8ebef] bg-[#fafbfc] bg-none p-0.5 [&_.button]:min-h-7.5 [&_.button]:pt-1.25 [&_.button]:pr-2 [&_.button]:pb-1.25 [&_.button]:pl-2"
        role="toolbar"
        aria-label={decodeDisplayText(`${label} formatting`)}
      >
        <Button
          type="button"
          disabled={disabled}
          variant="ghost"
          aria-label="Bold"
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold size={14} />
        </Button>
        <Button
          type="button"
          disabled={disabled}
          variant="ghost"
          aria-label="Italic"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic size={14} />
        </Button>
        <Button
          type="button"
          disabled={disabled}
          variant="ghost"
          aria-label="Bullet list"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List size={14} />
        </Button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
