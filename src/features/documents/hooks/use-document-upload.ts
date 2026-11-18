"use client";
import { useSyncExternalStore } from "react";
import { useStore } from "react-redux";
import type { AppStore } from "@/store/store";
import { useAppDispatch } from "@/store/hooks";
import { uploadDocumentVersion } from "../thunks/document-thunks";
const useDocumentStore = useStore.withTypes<AppStore>();
export function useDocumentUpload(projectId: string, documentId: string) {
  const session = useDocumentStore().documentUploads;
  const dispatch = useAppDispatch();
  const attempt = useSyncExternalStore(
    session.subscribe,
    () => session.read(documentId),
    () => undefined,
  );
  async function upload(file: File) {
    const original = session.begin(documentId, file);
    if (!original) return;
    try {
      await dispatch(
        uploadDocumentVersion({
          projectId,
          id: documentId,
          file: original.file,
          idempotencyKey: original.key,
        }),
      ).unwrap();
      session.finish(documentId, original.key);
    } catch (error) {
      session.finish(documentId, original.key, error);
    }
  }
  return { attempt, upload };
}
