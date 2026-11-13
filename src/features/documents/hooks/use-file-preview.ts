"use client";
import { useAppDispatch } from "@/store/hooks";
import { useEffect, useState } from "react";
import { readFilePreview } from "../thunks/document-thunks";
import type { FilePreview } from "../interfaces/file-preview";
export type { FilePreview } from "../interfaces/file-preview";
type PreviewResult = {
  sourceKey: string;
  content?: FilePreview;
  hasFailed?: boolean;
};
/** Temporary URLs belong to one attachment/version and are released on close or source change. */
export function useFilePreview({
  projectId,
  attachmentId,
  refreshKey,
}: {
  projectId: string;
  attachmentId?: string;
  refreshKey?: string | number;
}) {
  const dispatch = useAppDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<PreviewResult>();
  const sourceKey = JSON.stringify([projectId, attachmentId, refreshKey]);
  useEffect(() => {
    if (!isOpen || !attachmentId) return;
    let active = true;
    let objectUrl: string | null = null;
    const request = dispatch(readFilePreview({ projectId, id: attachmentId }));
    request
      .unwrap()
      .then((content) => {
        objectUrl = content.url;
        if (active) setResult({ sourceKey, content });
        else if (objectUrl) URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) setResult({ sourceKey, hasFailed: true });
      });
    return () => {
      active = false;
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [dispatch, projectId, attachmentId, sourceKey, isOpen]);
  const current = result?.sourceKey === sourceKey ? result : undefined;
  return {
    isOpen,
    onOpenChange: setIsOpen,
    preview: current?.content ?? null,
    hasFailed: current?.hasFailed ?? false,
    openPreview: () => {
      setResult(undefined);
      setIsOpen(true);
    },
  };
}
