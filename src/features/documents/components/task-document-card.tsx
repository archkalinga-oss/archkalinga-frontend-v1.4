"use client";
import { LatestDocumentFile } from "@/features/documents/components/latest-document-file";
import {
  DocumentKind,
  type InputDocumentKind,
} from "@/features/documents/enums/document-kind";
import {
  loadDocumentHistory,
  uploadDocumentVersion,
} from "@/features/documents/thunks/document-thunks";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { Button } from "@/shared/ui/button";
import { FileUploadButton } from "@/shared/ui/file-upload-button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { FileText } from "lucide-react";

import type { RootState } from "@/store/store";
export function TaskDocumentCard({
  projectId,
  row,
  kind,
  checklistItemId,
  canUpload,
  canManage,
  setInputError,
  onHistory,
  onEdit,
  onReference,
  onDelete,
}: {
  projectId: string;
  row: RootState["documents"]["list"][number];
  kind?: InputDocumentKind;
  checklistItemId?: string;
  canUpload: boolean;
  canManage: boolean;
  setInputError: (message: string) => void;
  onHistory: (document: { id: string; name: string }) => void;
  onEdit: (id: string) => void;
  onReference: (target: { id: string; revision: number }) => void;
  onDelete: (id: string) => void;
}) {
  const { document: doc, definition } = row;
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <FileText className="mt-1 text-blue-500" size={20} />
          <div>
            <h3 className="m-0 text-sm font-semibold">{definition.name}</h3>
            <p className="mt-1 text-xs text-slate-500">
              {definition.description || "No description added."}
            </p>
          </div>
        </div>
        {!kind && !checklistItemId && (
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
            {doc.kind === DocumentKind.Starter ? "Starter input" : "Reference"}
          </span>
        )}
      </div>
      <LatestDocumentFile projectId={projectId} documentId={doc.id} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canUpload && (
          <FileUploadButton
            label={
              state.currentVersionsByDocumentId[doc.id]
                ? "Upload new version"
                : "Upload file"
            }
            name={definition.name}
            disabled={state.saving}
            onFile={(file) => {
              if (file.size > 10 * 1024 * 1024) {
                setInputError("Each file must be at most 10 MiB.");
                return;
              }
              setInputError("");
              void dispatch(
                uploadDocumentVersion({ projectId, id: doc.id, file }),
              );
            }}
          />
        )}
        <Button
          variant="ghost"
          onClick={() => {
            onHistory({ id: doc.id, name: definition.name });
            void dispatch(loadDocumentHistory({ projectId, id: doc.id }));
          }}
        >
          Version history
        </Button>
        {canManage && (
          <ActionMenu
            label="Document options"
            compact
            ariaLabel={`Document options for ${definition.name}`}
          >
            <ActionMenuItem onClick={() => onEdit(doc.id)}>
              Edit requirement
            </ActionMenuItem>
            <ActionMenuItem
              onClick={() => {
                onReference({
                  id: doc.id,
                  revision: doc.revision,
                });
              }}
            >
              Use an existing file
            </ActionMenuItem>
            <div className="my-1 border-t border-slate-100" />
            <ActionMenuItem danger onClick={() => onDelete(doc.id)}>
              Delete requirement
            </ActionMenuItem>
          </ActionMenu>
        )}
      </div>
    </article>
  );
}
