"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import Image from "next/image";
import type { ReactNode } from "react";
import type { FilePreview } from "../interfaces/file-preview";

type FilePreviewContentProps = {
  preview: FilePreview;
  fileName?: string;
  unsupportedContent: ReactNode;
};

/** Current versions and captured evidence share rendering, while owning their own labels and loading states. */
export function FilePreviewContent({
  preview,
  fileName,
  unsupportedContent,
}: FilePreviewContentProps) {
  switch (preview.kind) {
    case "text":
      return (
        <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-xs">
          {preview.text}
        </pre>
      );
    case "image":
      return (
        <Image
          unoptimized
          width={1200}
          height={900}
          src={preview.url}
          alt={decodeDisplayText(fileName ?? "Uploaded file")}
          className="max-h-[65vh] max-w-full object-contain"
        />
      );
    case "pdf":
      return (
        <iframe
          sandbox=""
          title={decodeDisplayText(fileName ?? "PDF preview")}
          src={preview.url}
          className="h-[65vh] w-full"
        />
      );
    case "unsupported":
      return unsupportedContent;
  }
}
