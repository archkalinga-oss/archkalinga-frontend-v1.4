"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { useFilePreview } from "../hooks/use-file-preview";

import { FilePreviewContent } from "./file-preview-content";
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
        title={decodeDisplayText(name)}
        description="Evidence captured with this submission. Later uploads do not change this file."
        wide
      >
        {hasFailed ? (
          <p role="alert">
            The preview could not load. Download the evidence to view it.
          </p>
        ) : !preview ? (
          <p role="status">Loading evidence…</p>
        ) : (
          <FilePreviewContent
            preview={preview}
            fileName={name}
            unsupportedContent={
              <p>
                Preview is unavailable for this file type. Download the evidence
                to open it.
              </p>
            }
          />
        )}
      </Modal>
    </>
  );
}
