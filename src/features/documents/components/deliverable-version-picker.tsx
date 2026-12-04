"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";

import {
  loadDocumentHistory,
  loadTaskDocuments,
} from "@/features/documents/thunks/document-thunks";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import type { TaskBundleInput } from "../../tasks/api/task-bundle-api";
import { TaskSelect } from "../../tasks/components/dependencies/dependency-fields";
export function DeliverableVersionPicker({
  projectId,
  onSelect,
}: {
  projectId: string;
  onSelect: (
    source: TaskBundleInput["starterDocuments"][number] & {
      mode: "FROM_DELIVERABLE";
      sourceAttachmentId: string;
    },
  ) => void;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  const [taskId, setTaskId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (taskId) {
      const pending = dispatch(
        loadTaskDocuments({ projectId, taskId, offset }),
      );
      return () => pending.abort();
    }
  }, [dispatch, projectId, taskId, offset, state.version]);
  useEffect(() => {
    if (documentId) {
      const pending = dispatch(
        loadDocumentHistory({ projectId, id: documentId }),
      );
      return () => pending.abort();
    }
  }, [dispatch, projectId, documentId, state.version]);
  const selected = state.list.find((d) => d.document.id === documentId);
  return (
    <fieldset className="grid gap-4 rounded-lg border border-slate-200 p-4">
      <legend>Choose an exact output version</legend>
      <TaskSelect
        projectId={projectId}
        value={taskId}
        label="Source task"
        onChange={(id) => {
          setTaskId(id);
          setDocumentId("");
          setOffset(0);
        }}
      />
      {taskId && (
        <label>
          Source deliverable
          <SelectField
            value={documentId}
            onValueChange={setDocumentId}
            options={[
              { value: "", label: "Choose deliverable" },
              ...state.list
                .filter(
                  (d) =>
                    d.document.kind === "DELIVERABLE" && !d.document.deletedAt,
                )
                .map((d) => ({
                  value: d.document.id,
                  label: d.definition.name,
                })),
            ]}
          />
        </label>
      )}
      {state.loading && <p role="status">Loading deliverables…</p>}
      {state.error && (
        <p role="alert" className="text-red-700">
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      {documentId &&
        state.history?.document.id === documentId &&
        state.history.versions
          .filter((v) => !v.tombstonedAt)
          .map((v) => (
            <Button
              type="button"
              variant="secondary"
              key={v.id}
              disabled={!selected}
              onClick={() => {
                if (selected)
                  onSelect({
                    mode: "FROM_DELIVERABLE",
                    name: selected.definition.name,
                    description: selected.definition.description,
                    sourceTaskId: taskId,
                    sourceDocumentId: documentId,
                    sourceAttachmentId: v.id,
                  });
              }}
            >
              {decodeDisplayText(v.fileName)} · version {v.version}
            </Button>
          ))}
      {state.list.length > 0 && state.list.length % 30 === 0 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOffset(state.list.length)}
        >
          More documents
        </Button>
      )}
    </fieldset>
  );
}
