"use client";
import { displayDate } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { FileText, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { useFilePreview } from "../hooks/use-file-preview";
import {
  downloadDocumentVersion,
  loadCurrentDocumentVersion,
} from "../thunks/document-thunks";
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
    const request = dispatch(
      loadCurrentDocumentVersion({ projectId, id: documentId }),
    );
    return () => request.abort();
  }, [dispatch, projectId, documentId, version]);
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
                {file.fileName}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Version {file.version} ·{" "}
                {file.byteSize < 1024
                  ? `${file.byteSize} B`
                  : `${(file.byteSize / 1024).toFixed(1)} KB`}{" "}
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
        title={file?.fileName ?? "File preview"}
        description="Current uploaded file. Submission history retains the evidence captured at review time."
        wide
      >
        {previewError ? (
          <p role="alert" className="text-sm text-red-700">
            The preview could not load. Download the file to view it.
          </p>
        ) : !preview ? (
          <p role="status">Loading preview…</p>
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
            alt={file?.fileName ?? "Uploaded file"}
            className="max-h-[65vh] max-w-full object-contain"
          />
        ) : preview.kind === "pdf" ? (
          <iframe
            sandbox=""
            title={file?.fileName ?? "PDF preview"}
            src={preview.url!}
            className="h-[65vh] w-full"
          />
        ) : (
          <p className="text-sm text-slate-600">
            Preview is unavailable for this file type. Use Download file to open
            it.
          </p>
        )}
      </Modal>
    </>
  );
}
