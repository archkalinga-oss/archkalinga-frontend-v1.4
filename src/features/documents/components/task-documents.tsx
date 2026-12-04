"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { useRetryKey } from "@/shared/lib/use-retry-key";
import { userMessage } from "@/shared/lib/user-message";
import { DocumentKind, type InputDocumentKind } from "../enums/document-kind";

import { DeliverableVersionPicker } from "@/features/documents/components/deliverable-version-picker";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectTaskDocumentsRefreshKey } from "@/store/refresh-selectors";
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import {
  deleteDocumentDefinition,
  loadTaskDocuments,
  referenceDocumentVersion,
} from "../thunks/document-thunks";
import { DocumentDefinitionForm } from "./document-definition-form";
import { DocumentHistory } from "./document-history";
import { TaskDocumentCard } from "./task-document-card";
type TaskDocumentsProps = {
  projectId: string;
  taskId: string;
  canManage: boolean;
  checklistItemId?: string;
  kind?: InputDocumentKind;
  canUpload?: boolean;
  heading?: string;
  description?: string;
};
export function TaskDocuments(props: TaskDocumentsProps) {
  return (
    <TaskDocumentsSession
      key={JSON.stringify([
        props.projectId,
        props.taskId,
        props.checklistItemId,
        props.kind,
      ])}
      {...props}
    />
  );
}
function TaskDocumentsSession({
  projectId,
  taskId,
  canManage,
  checklistItemId,
  kind,
  canUpload = canManage,
  heading,
  description,
}: TaskDocumentsProps) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  const refreshKey = useAppSelector(selectTaskDocumentsRefreshKey);
  const [editing, setEditing] = useState<string>();
  const [historyDocument, setHistoryDocument] = useState<{
    id: string;
    name: string;
  }>();
  const [creating, setCreating] = useState(false);
  const [referencing, setReferencing] = useState<string>();
  const [referenceTarget, setReferenceTarget] = useState<{
    id: string;
    revision: number;
  }>();
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [inputError, setInputError] = useState("");
  useEffect(() => {
    const pending = dispatch(loadTaskDocuments({ projectId, taskId }));
    return () => pending.abort();
  }, [dispatch, projectId, taskId, refreshKey]);
  const documents = state.list.filter(
    (row) =>
      row.document.taskId === taskId &&
      !row.document.deletedAt &&
      (!kind || row.document.kind === kind) &&
      (checklistItemId
        ? row.document.checklistItemId === checklistItemId
        : !row.document.checklistItemId),
  );
  const selected = state.list.find((row) => row.document.id === editing);
  const reference = referenceTarget;
  return (
    <section className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="m-0 text-base">
          {decodeDisplayText(
            heading ??
              (checklistItemId
                ? "Deliverable requirements"
                : kind === DocumentKind.Starter
                  ? "Starter documents"
                  : kind === DocumentKind.Reference
                    ? "Reference documents"
                    : "Task documents"),
          )}
        </h2>
        {canManage && (
          <Button variant="secondary" onClick={() => setCreating(true)}>
            {checklistItemId
              ? "Define expected output"
              : kind === DocumentKind.Reference
                ? "Add reference"
                : "Add input document"}
          </Button>
        )}
      </div>
      {description && (
        <p className="-mt-2 text-sm leading-relaxed text-slate-600">
          {decodeDisplayText(description)}
        </p>
      )}
      {(state.error || inputError) && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            inputError || state.error,
            "We couldn’t complete this file action. Please try again.",
          )}
        </p>
      )}
      {state.loading && (
        <p role="status" className="text-xs text-slate-500">
          Loading documents…
        </p>
      )}
      <div className="grid gap-3">
        {documents.map((row) => (
          <TaskDocumentCard
            key={row.document.id}
            row={row}
            projectId={projectId}
            kind={kind}
            checklistItemId={checklistItemId}
            canUpload={canUpload}
            canManage={canManage}
            setInputError={setInputError}
            onHistory={setHistoryDocument}
            onEdit={setEditing}
            onReference={(target) => {
              setReferenceTarget(target);
              setReferencing(target.id);
            }}
            onDelete={setConfirmDelete}
          />
        ))}
      </div>
      {!documents.length && !state.loading && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
          <FileText className="mx-auto mb-3 text-slate-300" />
          <h3 className="text-sm font-semibold">
            {checklistItemId
              ? "No expected outputs defined"
              : kind === DocumentKind.Reference
                ? "No reference documents"
                : "No input documents provided"}
          </h3>
          <p className="text-xs text-slate-500">
            {checklistItemId
              ? "Define what should be delivered. Assignees attach their output files as work progresses."
              : canManage
                ? "Add instructions, starter files or references for the people doing this work."
                : "The parent task has no starter or reference documents to show."}
          </p>
        </div>
      )}
      {state.list.length > 0 && state.list.length % 30 === 0 && (
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadTaskDocuments({
                projectId,
                taskId,
                offset: state.list.length,
              }),
            )
          }
        >
          More documents
        </Button>
      )}
      <Modal
        open={!!historyDocument}
        onOpenChange={(open) => {
          if (!open) setHistoryDocument(undefined);
        }}
        title="Version history"
        description={decodeDisplayText(historyDocument?.name)}
        wide
      >
        {historyDocument && (
          <DocumentHistory
            projectId={projectId}
            documentId={historyDocument.id}
            canManage={canManage}
          />
        )}
      </Modal>
      <Modal
        open={creating || !!editing}
        onOpenChange={(open) => {
          if (!open && !state.saving) {
            setCreating(false);
            setEditing(undefined);
          }
        }}
        title={decodeDisplayText(
          selected
            ? "Edit document requirement"
            : checklistItemId
              ? "Define expected output"
              : kind === DocumentKind.Reference
                ? "Add reference"
                : "Add input document",
        )}
      >
        <DocumentDefinitionForm
          key={editing ?? "new"}
          projectId={projectId}
          taskId={taskId}
          selected={selected}
          checklistItemId={checklistItemId}
          kind={kind}
          onSaved={() => {
            setCreating(false);
            setEditing(undefined);
          }}
        />
      </Modal>
      <Modal
        open={!!referencing}
        onOpenChange={(open) => {
          if (!open) setReferencing(undefined);
        }}
        title="Use an existing output version"
      >
        {reference && (
          <DeliverableVersionPicker
            projectId={projectId}
            onSelect={(source) => {
              void dispatch(
                referenceDocumentVersion({
                  projectId,
                  id: reference.id,
                  sourceAttachmentId: source.sourceAttachmentId,
                  idempotencyKey: retryKey({
                    target: reference.id,
                    revision: reference.revision,
                    source: source.sourceAttachmentId,
                  }),
                  expectedRevision: reference.revision,
                }),
              )
                .unwrap()
                .then(() => setReferencing(undefined))
                .catch(() => {});
            }}
          />
        )}
      </Modal>
      <Modal
        open={!!confirmDelete}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(undefined);
        }}
        title="Delete document definition"
      >
        <p className="text-sm text-slate-500">
          Delete this document definition? Documents used in a submission or
          linked elsewhere may need to be kept.
        </p>
        <Button
          variant="danger"
          disabled={state.saving}
          onClick={async () => {
            const row = state.list.find((d) => d.document.id === confirmDelete);
            if (row) {
              try {
                await dispatch(
                  deleteDocumentDefinition({
                    projectId,
                    id: row.document.id,
                    expectedRevision: row.document.revision,
                  }),
                ).unwrap();
                setConfirmDelete(undefined);
              } catch {
                /* Show the server denial. */
              }
            }
          }}
        >
          Delete definition
        </Button>
      </Modal>
    </section>
  );
}
