"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { displayDate } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { FileText, Image as ImageIcon } from "lucide-react";
import { useEffect } from "react";
import { useFilePreview } from "../hooks/use-file-preview";
import {
  downloadDocumentVersion,
  loadCurrentDocumentVersion,
} from "../thunks/document-thunks";
import { FilePreviewContent } from "./file-preview-content";
export function LatestDocumentFile({
  projectId,
  documentId,
}: {
  projectId: string;
  documentId: string;
}) {
  const dispatch = useAppDispatch();
  const version = useAppSelector((s) => s.documents.version);
  const failed = useAppSelector(
    (s) => s.documents.currentVersionErrors[documentId],
  );
  const file = useAppSelector(
    (s) => s.documents.currentVersionsByDocumentId[documentId],
  );
  useEffect(() => {
    if (file !== undefined) return;
    const request = dispatch(
      loadCurrentDocumentVersion({ projectId, id: documentId }),
    );
    return () => request.abort();
  }, [dispatch, projectId, documentId, version, file]);
  const {
    isOpen,
    onOpenChange,
    preview,
    hasFailed: previewError,
    openPreview,
  } = useFilePreview({
    projectId,
    attachmentId: file?.id,
    refreshKey: file ? `${file.version}:${file.tombstonedAt ?? ""}` : undefined,
  });

  return (
    <>
      <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
        {file ? (
          <>
            <div className="min-w-0">
              <p className="m-0 flex items-center gap-2 break-all text-sm font-medium">
                {file.contentType.startsWith("image/") ? (
                  <ImageIcon size={16} />
                ) : (
                  <FileText size={16} />
                )}{" "}
                {decodeDisplayText(file.fileName)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Version {file.version} ·{" "}
                {decodeDisplayText(
                  file.byteSize < 1024
                    ? `${file.byteSize} B`
                    : `${(file.byteSize / 1024).toFixed(1)} KB`,
                )}{" "}
                · {displayDate(file.createdAt)}
                {file.tombstonedAt ? " · Removed" : ""}
              </p>
            </div>
            {!file.tombstonedAt && (
              <Button variant="ghost" onClick={openPreview}>
                Preview file
              </Button>
            )}
            {!file.tombstonedAt && (
              <Button
                variant="secondary"
                onClick={() =>
                  void dispatch(
                    downloadDocumentVersion({
                      projectId,
                      id: file.id,
                      fileName: file.fileName,
                    }),
                  )
                }
              >
                Download file
              </Button>
            )}
          </>
        ) : (
          <span className="text-xs text-slate-500">
            {failed
              ? "Latest file unavailable. Open version history to retry."
              : file === null
                ? "Awaiting first upload"
                : "Loading latest file…"}
          </span>
        )}
      </div>
      <Modal
        open={isOpen}
        onOpenChange={onOpenChange}
        title={decodeDisplayText(file?.fileName ?? "File preview")}
        description="Current uploaded file. Submission history retains the evidence captured at review time."
        wide
      >
        {previewError ? (
          <p role="alert" className="text-sm text-red-700">
            The preview could not load. Download the file to view it.
          </p>
        ) : !preview ? (
          <p role="status">Loading preview…</p>
        ) : (
          <FilePreviewContent
            preview={preview}
            fileName={file?.fileName}
            unsupportedContent={
              <p className="text-sm text-slate-600">
                Preview is unavailable for this file type. Use Download file to
                open it.
              </p>
            }
          />
        )}
      </Modal>
    </>
  );
}
