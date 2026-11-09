"use client";
import { SelectField } from "@/shared/ui/select-field";
import { LatestDocumentFile } from "./LatestDocumentFile";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/action-menu";
import { userMessage } from "@/shared/lib/user-message";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { FileUploadButton } from "@/shared/ui/file-upload-button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Modal } from "@/shared/ui/dialog";
import { DeliverableVersionPicker } from "@/features/tasks/create-task/components/deliverable-version-picker";
import { DocumentHistory } from "./DocumentHistory";
import {
  loadTaskDocuments,
  defineTaskDocument,
  loadDocumentHistory,
  uploadDocumentVersion,
  reviseDocumentDefinition,
  deleteDocumentDefinition,
  referenceDocumentVersion,
} from "./documentThunks";
export function TaskDocuments({
  projectId,
  taskId,
  canManage,
  checklistItemId,
  kind,
  canUpload = canManage,
  heading,
  description,
}: {
  projectId: string;
  taskId: string;
  canManage: boolean;
  checklistItemId?: string;
  kind?: "STARTER" | "REFERENCE";
  canUpload?: boolean;
  heading?: string;
  description?: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  const taskVersion = useAppSelector((s) => s.tasks.version);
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
  }, [dispatch, projectId, taskId, state.version, taskVersion]);
  const documents = state.list.filter(
    (row) =>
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
          {heading ??
            (checklistItemId
              ? "Deliverable requirements"
              : kind === "STARTER"
                ? "Starter documents"
                : kind === "REFERENCE"
                  ? "Reference documents"
                  : "Task documents")}
        </h2>
        {canManage && (
          <Button variant="secondary" onClick={() => setCreating(true)}>
            {checklistItemId
              ? "Define expected output"
              : kind === "REFERENCE"
                ? "Add reference"
                : "Add input document"}
          </Button>
        )}
      </div>
      {description && (
        <p className="-mt-2 text-sm leading-relaxed text-slate-600">
          {description}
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
        {documents.map(({ document: doc, definition }) => (
          <article
            key={doc.id}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <FileText className="mt-1 text-blue-500" size={20} />
                <div>
                  <h3 className="m-0 text-sm font-semibold">
                    {definition.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {definition.description || "No description added."}
                  </p>
                </div>
              </div>
              {!kind && !checklistItemId && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
                  {doc.kind === "STARTER" ? "Starter input" : "Reference"}
                </span>
              )}
            </div>
            <LatestDocumentFile projectId={projectId} id={doc.id} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {canUpload && (
                <FileUploadButton
                  label={
                    state.previews[doc.id]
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
                  setHistoryDocument({ id: doc.id, name: definition.name });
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
                  <ActionMenuItem onClick={() => setEditing(doc.id)}>
                    Edit requirement
                  </ActionMenuItem>
                  <ActionMenuItem
                    onClick={() => {
                      setReferenceTarget({
                        id: doc.id,
                        revision: doc.revision,
                      });
                      setReferencing(doc.id);
                    }}
                  >
                    Use an existing file
                  </ActionMenuItem>
                  <div className="my-1 border-t border-slate-100" />
                  <ActionMenuItem
                    danger
                    onClick={() => setConfirmDelete(doc.id)}
                  >
                    Delete requirement
                  </ActionMenuItem>
                </ActionMenu>
              )}
            </div>
          </article>
        ))}
      </div>
      {!documents.length && !state.loading && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
          <FileText className="mx-auto mb-3 text-slate-300" />
          <h3 className="text-sm font-semibold">
            {checklistItemId
              ? "No expected outputs defined"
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
        description={historyDocument?.name}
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
        title={
          selected
            ? "Edit document requirement"
            : checklistItemId
              ? "Define expected output"
              : kind === "REFERENCE"
                ? "Add reference"
                : "Add input document"
        }
      >
        <form
          key={editing ?? "new"}
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const name = String(form.get("name"));
            const description = String(form.get("description"));
            try {
              if (selected)
                await dispatch(
                  reviseDocumentDefinition({
                    projectId,
                    id: selected.document.id,
                    body: {
                      name,
                      description,
                      expectedRevision: selected.document.revision,
                    },
                  }),
                ).unwrap();
              else
                await dispatch(
                  defineTaskDocument({
                    projectId,
                    taskId,
                    body: {
                      name,
                      description,
                      kind: checklistItemId
                        ? "DELIVERABLE"
                        : (kind ??
                          (form.get("kind") === "REFERENCE"
                            ? "REFERENCE"
                            : "STARTER")),
                      ...(checklistItemId ? { checklistItemId } : {}),
                    },
                  }),
                ).unwrap();
              setCreating(false);
              setEditing(undefined);
            } catch {
              /* Preserve the definition draft. */
            }
          }}
        >
          <label className="grid gap-2 text-xs">
            Name
            <Input
              name="name"
              required
              maxLength={300}
              defaultValue={selected?.definition.name ?? ""}
            />
          </label>
          {!selected && !checklistItemId && !kind && (
            <label className="grid gap-2 text-xs">
              Kind
              <SelectField
                name="kind"
                aria-label="Document kind"
                options={[
                  { value: "STARTER", label: "Starter document" },
                  { value: "REFERENCE", label: "Reference document" },
                ]}
              />
            </label>
          )}
          <label className="grid gap-2 text-xs">
            Description
            <Textarea
              name="description"
              maxLength={10000}
              defaultValue={selected?.definition.description ?? ""}
            />
          </label>
          {state.error && (
            <p role="alert" className="text-red-700">
              {userMessage(
                state.error,
                "We couldn’t complete this file action. Please try again.",
              )}
            </p>
          )}
          <Button type="submit" disabled={state.saving}>
            {selected
              ? "Save changes"
              : checklistItemId
                ? "Save output requirement"
                : "Save input"}
          </Button>
        </form>
      </Modal>
      <Modal
        open={!!referencing}
        onOpenChange={(open) => {
          if (!open) setReferencing(undefined);
        }}
        title="Reference an existing deliverable"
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
