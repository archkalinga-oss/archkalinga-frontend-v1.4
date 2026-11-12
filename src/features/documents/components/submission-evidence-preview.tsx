"use client";

import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import Image from "next/image";
import { useFilePreview } from "../hooks/use-file-preview";

export function SubmissionEvidencePreview({
  projectId,
  attachmentId,
  name,
}: {
  projectId: string;
  attachmentId: string;
  name: string;
}) {
  const { isOpen, onOpenChange, preview, hasFailed, openPreview } =
    useFilePreview({ projectId, attachmentId });
  return (
    <>
      <Button variant="secondary" onClick={openPreview}>
        Preview evidence
      </Button>
      <Modal
        open={isOpen}
        onOpenChange={onOpenChange}
        title={name}
        description="Evidence captured with this submission. Later uploads do not change this file."
        wide
      >
        {hasFailed ? (
          <p role="alert">
            The preview could not load. Download the evidence to view it.
          </p>
        ) : !preview ? (
          <p role="status">Loading evidence…</p>
        ) : preview.kind === "text" ? (
          <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-xs">
            {preview.text}
          </pre>
        ) : preview.kind === "image" ? (
          <Image
            unoptimized
            width={1200}
            height={900}
            src={preview.url!}
            alt={name}
            className="max-h-[65vh] max-w-full object-contain"
          />
        ) : preview.kind === "pdf" ? (
          <iframe
            sandbox=""
            title={name}
            src={preview.url!}
            className="h-[65vh] w-full"
          />
        ) : (
          <p>
            Preview is unavailable for this file type. Download the evidence to
            open it.
          </p>
        )}
      </Modal>
    </>
  );
}
