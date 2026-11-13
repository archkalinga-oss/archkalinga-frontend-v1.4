"use client";
import { richPlainText } from "@/shared/components/rich-value";
import { createChangeRequest } from "../thunks/request-thunks";

import { loadTaskDocuments } from "@/features/documents/thunks/document-thunks";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useRef, useState } from "react";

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
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [requestFormValues, setRequestFormValues] =
    useState<ChangeRequestFields>({
      title: "",
      reason: "",
      proposal: "",
      impact: "SCOPE",
      priority: "NORMAL",
      checklistId: "",
      documentIds: [],
      cost: "",
      days: "",
    });
  const {
    title,
    reason,
    proposal,
    impact,
    priority,
    checklistId,
    documentIds,
    cost,
    days,
  } = requestFormValues;
  const checklists = useAppSelector((s) => s.tasks.checklists);
  const checklistIds = useAppSelector((s) => s.tasks.taskChecklistIds[taskId]);
  const documents = useAppSelector((s) => s.documents.list);
  useEffect(() => {
    if (isFormOpen) {
      const pending = dispatch(loadTaskDocuments({ projectId, taskId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, taskId, isFormOpen]);
  const retryRef = useRef<{
    json: string;
    key: string;
  }>(undefined);
  async function submitRequest() {
    if (!richPlainText(proposal).trim()) {
      setInputError(
        "Describe the proposed changes before creating the request.",
      );
      return;
    }
    setInputError("");
    const createRequestPayload: CreateChangeRequestDto = {
      title,
      reason,
      proposedChanges: proposal,
      documentIds,
      ...(checklistId ? { checklistItemId: checklistId } : {}),
      impactType: impact,
      priority,
      costImpact: cost ? Number(cost) : null,
      timeImpactDays: days ? Number(days) : null,
      idempotencyKey: "",
    };
    const json = JSON.stringify(createRequestPayload);
    if (retryRef.current?.json !== json)
      retryRef.current = { json, key: crypto.randomUUID() };
    createRequestPayload.idempotencyKey = retryRef.current.key;
    try {
      await dispatch(
        createChangeRequest({ projectId, taskId, body: createRequestPayload }),
      ).unwrap();
      setIsFormOpen(false);
      setRequestFormValues((current) => ({
        ...current,
        title: "",
        reason: "",
        proposal: "",
      }));
    } catch {
      /* Keep the draft and intent. */
    }
  }
  function updateFields(patch: Partial<ChangeRequestFields>) {
    setRequestFormValues((current) => ({ ...current, ...patch }));
  }
  return {
    inputError,
    isFormOpen,
    toggleForm: () => setIsFormOpen((value) => !value),
    values: requestFormValues,
    updateFields,
    submitRequest,
    checklistChoices:
      checklistIds?.map((id) => ({
        value: id,
        label: checklists[id]?.title ?? "Checklist",
      })) ?? [],
    documents: documents.filter(
      (row) => row.document.taskId === taskId && !row.document.deletedAt,
    ),
  };
}
