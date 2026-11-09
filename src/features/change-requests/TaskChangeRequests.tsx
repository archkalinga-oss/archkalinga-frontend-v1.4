"use client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { SelectField } from "@/shared/ui/select-field";
import { userMessage } from "@/shared/lib/user-message";

import { Checkbox } from "@/shared/ui/checkbox";
import { loadTaskDocuments } from "@/features/documents/documentThunks";
import { richPlainText } from "@/shared/components/rich-value";
import { RichContentField } from "@/shared/components/rich-content";
import { RequestDetailPanel } from "./RequestDetailPanel";
import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  loadChangeRequests,
  loadChangeRequest,
  createChangeRequest,
} from "./requestThunks";
import type { operations } from "@/shared/api/schema";
type Create =
  operations["ChangeRequestsController_create"]["requestBody"]["content"]["application/json"];
export function TaskChangeRequests({
  projectId,
  taskId,
}: {
  projectId: string;
  taskId: string;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.requests);
  const [inputError, setInputError] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [proposal, setProposal] = useState("");
  const [impact, setImpact] = useState<Create["impactType"]>("SCOPE");
  const [priority, setPriority] =
    useState<NonNullable<Create["priority"]>>("NORMAL");
  const checklists = useAppSelector((s) => s.tasks.checklists);
  const checklistIds = useAppSelector((s) => s.tasks.taskChecklistIds[taskId]);
  const documents = useAppSelector((s) => s.documents.list);
  const [checklistId, setChecklistId] = useState("");
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  useEffect(() => {
    if (creating) {
      const pending = dispatch(loadTaskDocuments({ projectId, taskId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, taskId, creating]);
  const [cost, setCost] = useState("");
  const [days, setDays] = useState("");
  const retry = useRef<{
    json: string;
    key: string;
  }>(undefined);
  useEffect(() => {
    const request = dispatch(loadChangeRequests({ projectId, taskId }));
    return () => request.abort();
  }, [dispatch, projectId, taskId, state.version]);
  const [requestId, setRequestId] = useState<string>();
  useEffect(() => {
    if (requestId) {
      const pending = dispatch(loadChangeRequest({ projectId, requestId }));
      return () => pending.abort();
    }
  }, [dispatch, projectId, requestId, state.version]);
  const detail = state.detail;
  return (
    <>
      <div className="toolbar flex justify-end items-center [gap:16px] [margin-bottom:20px] flex-wrap [&_input]:[width:250px] [@media(max-width:760px)]:[&_input]:w-full">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setCreating(!creating)}
        >
          New request
        </Button>
      </div>
      {state.error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that update. Please try again.",
          )}
        </p>
      )}
      {inputError && (
        <p role="alert" className="text-sm text-red-700">
          {inputError}
        </p>
      )}
      {creating && (
        <form
          className="stack grid [gap:18px] panel bg-white [border:1px_solid_var(--border)] [border-radius:12px] [padding:28px] [margin:22px_0] [@media(max-width:760px)]:[padding:20px]"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!richPlainText(proposal).trim()) {
              setInputError(
                "Describe the proposed changes before creating the request.",
              );
              return;
            }
            setInputError("");
            const body: Create = {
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
            const json = JSON.stringify(body);
            if (retry.current?.json !== json)
              retry.current = { json, key: crypto.randomUUID() };
            body.idempotencyKey = retry.current.key;
            try {
              await dispatch(
                createChangeRequest({ projectId, taskId, body }),
              ).unwrap();
              setCreating(false);
              setTitle("");
              setReason("");
              setProposal("");
            } catch {
              /* Keep the draft and intent. */
            }
          }}
        >
          <label>
            Title
            <Input
              required
              maxLength={300}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Reason
            <Textarea
              required
              maxLength={10000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <RichContentField
            label="Proposed changes"
            value={proposal}
            onChange={setProposal}
          />
          <div className="fields grid [grid-template-columns:1fr_1fr] [gap:20px] [&_small]:block [&_small]:[color:var(--muted)] [&_small]:[margin-bottom:8px] [@media(max-width:760px)]:[grid-template-columns:1fr]">
            <label>
              Impact type
              <SelectField
                value={impact}
                onValueChange={(next) =>
                  setImpact(next as Create["impactType"])
                }
                aria-label="Impact type"
                options={["SCOPE", "TIME", "COST", "QUALITY", "OTHER"].map(
                  (i) => ({ value: i, label: i }),
                )}
              />
            </label>
            <label>
              Priority
              <SelectField
                value={priority}
                onValueChange={(next) =>
                  setPriority(next as NonNullable<Create["priority"]>)
                }
                aria-label="Priority"
                options={["LOW", "NORMAL", "HIGH", "URGENT"].map((i) => ({
                  value: i,
                  label: i,
                }))}
              />
            </label>
            <label>
              Cost impact
              <Input
                type="number"
                step="any"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </label>
            <label>
              Time impact (days)
              <Input
                type="number"
                step="any"
                value={days}
                onChange={(e) => setDays(e.target.value)}
              />
            </label>
          </div>
          <label className="grid gap-2 text-xs">
            Originating checklist (optional)
            <SelectField
              value={checklistId}
              onValueChange={(next) => setChecklistId(next)}
              aria-label="Originating checklist"
              options={[
                { value: "", label: "No originating checklist" },
                ...(checklistIds?.map((id) => ({
                  value: id,
                  label: checklists[id]?.title ?? "Checklist",
                })) ?? []),
              ]}
            />
          </label>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-xs text-slate-500">
              Affected documents
            </legend>
            {documents
              .filter(
                (row) =>
                  row.document.taskId === taskId && !row.document.deletedAt,
              )
              .map((row) => (
                <label
                  className="flex items-center gap-2 text-xs"
                  key={row.document.id}
                >
                  <Checkbox
                    checked={documentIds.includes(row.document.id)}
                    onCheckedChange={(checked) =>
                      setDocumentIds(
                        checked
                          ? [...documentIds, row.document.id]
                          : documentIds.filter((id) => id !== row.document.id),
                      )
                    }
                  />
                  {row.definition.name}
                </label>
              ))}
          </fieldset>
          <Button
            type="submit"
            className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
            disabled={state.saving}
          >
            Create request
          </Button>
        </form>
      )}
      {state.loading && <p>Loading requests…</p>}
      {state.list.items.map((request) => (
        <article
          className="definition-row [border-bottom:1px_solid_#edf0f4] [padding:18px_0] [&:last-child]:border-0 [&_h3]:[margin:0_0_12px]"
          key={request.id}
        >
          <div className="checklist-heading flex justify-between [gap:15px]">
            <h3>{request.title}</h3>
            <span className="badge [font-size:10px] inline-flex items-center [padding:4px_8px] [border-radius:5px] [background:#edf2f8] [color:#52637e] [white-space:nowrap] [&.DONE]:[background:#edf6ef] [&.DONE]:[color:#3d8d58] [&.IN_REVIEW]:[background:#fff5e1] [&.IN_REVIEW]:[color:#9b762d] [&.IN_PROGRESS]:[background:#edf2fe] [&.IN_PROGRESS]:[color:#466eaf]">
              {request.status}
            </span>
          </div>
          <p className="muted [color:var(--muted)]">{request.reason}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setRequestId(request.id)}
          >
            Open request
          </Button>
        </article>
      ))}
      {!state.list.items.length && !state.loading && (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>No change requests</h2>
          <p>Keep proposals and decisions connected to this task.</p>
        </div>
      )}
      {state.list.hasMore && (
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadChangeRequests({
                projectId,
                taskId,
                offset: state.list.items.length,
              }),
            )
          }
        >
          Load more requests
        </Button>
      )}
      {requestId && detail && <RequestDetailPanel projectId={projectId} />}
    </>
  );
}
