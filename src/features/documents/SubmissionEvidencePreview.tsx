"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { readFilePreview } from "./documentThunks";

type Preview = {
  kind: "text" | "image" | "pdf" | "unsupported";
  text: string | null;
  url: string | null;
};
export function SubmissionEvidencePreview({
  projectId,
  attachmentId,
  name,
}: {
  projectId: string;
  attachmentId: string;
  name: string;
}) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    let url: string | null = null;
    const request = dispatch(readFilePreview({ projectId, id: attachmentId }));
    request
      .unwrap()
      .then((result) => {
        url = result.url;
        if (active) setPreview(result);
        else if (url) URL.revokeObjectURL(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      request.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [dispatch, projectId, attachmentId, open]);
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setPreview(null);
          setFailed(false);
          setOpen(true);
        }}
      >
        Preview evidence
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={name}
        description="Evidence captured with this submission. Later uploads do not change this file."
        wide
      >
        {failed ? (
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
