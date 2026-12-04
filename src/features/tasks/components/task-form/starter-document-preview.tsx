"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { Modal } from "@/shared/ui/dialog";
import Image from "next/image";
import { useEffect, useState } from "react";

/** Preview local draft files without uploading them or sharing them with a viewer service. */
export function StarterDocumentPreview({
  file,
  onClose,
}: {
  file: File;
  onClose: () => void;
}) {
  const [content, setContent] = useState<{
    file: File;
    url: string;
    text?: string;
  }>();
  useEffect(() => {
    const reader = new FileReader();
    const text =
      file.type.startsWith("text/") || /\.(txt|csv|md)$/i.test(file.name);
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setContent({
          file,
          url: text ? "" : reader.result,
          ...(text ? { text: reader.result } : {}),
        });
      }
    };
    reader.onerror = () => setContent({ file, url: "" });
    if (text) reader.readAsText(file);
    else reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  const ready = content?.file === file ? content : undefined;
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={decodeDisplayText(file.name)}
      wide
    >
      {!ready ? (
        <p role="status">Loading preview…</p>
      ) : ready.text !== undefined ? (
        <pre className="package-file-text max-h-[65vh] overflow-auto whitespace-pre-wrap wrap-anywhere p-5 rounded-lg bg-[#f8fafd] bg-none">
          {ready.text}
        </pre>
      ) : ["image/png", "image/jpeg", "image/gif", "image/webp"].includes(
          file.type,
        ) ? (
        <Image
          unoptimized
          width={1200}
          height={800}
          className="package-file-preview block w-full min-h-90 max-h-[65vh] object-contain border-0 border-none border-[currentColor]"
          src={ready.url}
          alt={decodeDisplayText(file.name)}
        />
      ) : file.type === "application/pdf" ? (
        <iframe
          className="package-file-preview block w-full min-h-90 max-h-[65vh] object-contain border-0 border-none border-[currentColor]"
          src={ready.url}
          title={decodeDisplayText(file.name)}
        />
      ) : (
        <p className="package-empty flex flex-col items-center gap-2.5 text-center pt-8 pr-5 pb-8 pl-5 border border-dashed border-[#cdd7e5] rounded-[10px] bg-[#f8fafd] bg-none text-[#687386] [&_strong]:text-[#243248] [&_strong]:text-[15px] [&_p]:m-0 [&_p]:text-[13px]">
          Preview is not available for this file type. Your file is still
          included in the draft.
        </p>
      )}
    </Modal>
  );
}
