"use client";
import { richPlainText } from "@/shared/components/rich-value";
import { saveRequestFormDraft } from "../slices/request-slice";
import { emptyRequestFormDraft } from "../utils/request-form-draft";
import { createChangeRequest } from "../thunks/request-thunks";

import { loadTaskDocuments } from "@/features/documents/thunks/document-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";

import type { CreateChangeRequest as CreateChangeRequestDto } from "../interfaces/change-request";
import type {
  ChangeRequestFields,
  ChangeRequestFormController,
} from "../interfaces/change-request-form";
export function useChangeRequestForm(
  projectId: string,
  taskId: string,
): ChangeRequestFormController & {
  inputError: string;
  isFormOpen: boolean;
  toggleForm: () => void;
} {
  const dispatch = useAppDispatch();
  const [inputError, setInputError] = useState("");
  const userId = useAppSelector((s) => s.identity.profile?.id);
  const draftKey = JSON.stringify([userId, projectId, taskId]);
  const saved =
    useAppSelector((s) => s.requests.formDrafts[draftKey]) ??
    emptyRequestFormDraft;
  const isFormOpen = saved.open;
  const requestFormValues = saved.values;
  const { title, reason, proposal, impact, priority, documentIds, cost, days } =
    requestFormValues;
  const documents = useAppSelector((s) => s.documents.list);
  useEffect(() => {
    if (isFormOpen) {
      const pending = dispatch(loadTaskDocuments({ projectId, taskId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, taskId, isFormOpen]);
  async function submitRequest() {
    if (!title.trim() || !reason.trim()) {
      setInputError("Add a title and reason before creating the request.");
      return;
    }
    if (proposal.length > 20000) {
      setInputError("Proposed changes must be at most 20,000 characters.");
      return;
    }
    if (!richPlainText(proposal).trim()) {
      setInputError(
        "Describe the proposed changes before creating the request.",
      );
      return;
    }
    setInputError("");
    const createRequestPayload: CreateChangeRequestDto = {
      title: title.trim(),
      reason: reason.trim(),
      proposedChanges: proposal,
      documentIds,
      impactType: impact,
      priority,
      costImpact: cost ? Number(cost) : null,
      timeImpactDays: days ? Number(days) : null,
      idempotencyKey: "",
    };
    const json = JSON.stringify(createRequestPayload);
    const intent =
      saved.intent?.json === json
        ? saved.intent
        : { json, key: crypto.randomUUID() };
    dispatch(
      saveRequestFormDraft({ key: draftKey, draft: { ...saved, intent } }),
    );
    createRequestPayload.idempotencyKey = intent.key;
    try {
      await dispatch(
        createChangeRequest({ projectId, taskId, body: createRequestPayload }),
      ).unwrap();
      dispatch(
        saveRequestFormDraft({ key: draftKey, draft: emptyRequestFormDraft }),
      );
    } catch {
      /* Keep the draft and intent. */
    }
  }
  function updateFields(patch: Partial<ChangeRequestFields>) {
    dispatch(
      saveRequestFormDraft({
        key: draftKey,
        draft: { ...saved, values: { ...saved.values, ...patch } },
      }),
    );
  }
  return {
    inputError,
    isFormOpen,
    toggleForm: () =>
      dispatch(
        saveRequestFormDraft({
          key: draftKey,
          draft: { ...saved, open: !saved.open },
        }),
      ),
    values: requestFormValues,
    updateFields,
    submitRequest,
    documents: documents.filter(
      (row) => row.document.taskId === taskId && !row.document.deletedAt,
    ),
  };
}
