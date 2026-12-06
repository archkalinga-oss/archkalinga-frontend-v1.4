"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { useState } from "react";
import { useRequestDraftSession } from "../hooks/use-request-draft-session";
import { requestActionLabels } from "../enums/change-request";
import {
  permittedRequestActions,
  requestRecovery,
  requestDraftChanged,
  type ChangeRequest,
  type RequestCommand,
} from "../utils/request-workflow";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  commandChangeRequest,
  loadChangeRequest,
} from "../thunks/request-thunks";
export function RequestActions({
  projectId,
  request,
}: {
  projectId: string;
  request: ChangeRequest;
}) {
  const dispatch = useAppDispatch();
  const saving = useAppSelector((s) => s.requests.saving);
  const priority = [
    "ACCEPT",
    "PASS_DOWN",
    "PROPOSE_RESOLUTION",
    "TRANSFER",
    "REQUIRE_WORK",
    "ESCALATE",
    "RETURN",
    "REOPEN",
    "CLOSE",
  ];
  const choices = permittedRequestActions(request).sort(
    (a, b) => priority.indexOf(a) - priority.indexOf(b),
  );
  const { command: draft, setCommand, intent } = useRequestDraftSession();
  const { action, reason } = draft;
  const selected = choices.includes(action as RequestCommand["action"])
    ? (action as RequestCommand["action"])
    : choices[0];
  const changed = requestDraftChanged(reason, draft.revision, request.revision);
  const review = draft.review || changed;
  const notice =
    draft.notice ||
    (changed
      ? "This request changed while you were writing. Review the refreshed responsibility, solution and linked work before submitting your preserved draft."
      : "");
  const setReason = (reason: string) =>
    setCommand((old) => ({
      ...old,
      reason,
      revision: old.revision ?? request.revision,
    }));
  const setAction = (action: RequestCommand["action"]) =>
    setCommand((old) => ({
      ...old,
      action,
      revision: old.revision ?? request.revision,
    }));
  const [refreshing, setRefreshing] = useState(false);
  return (
    <section
      aria-label="Request actions"
      className="mt-5 grid gap-3 border-t border-slate-200 pt-5"
    >
      <h3 className="m-0 text-base font-semibold">Your next step</h3>
      {notice && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm"
        >
          <p>{normalizeText(notice)}</p>
          {review && (
            <Button
              variant="secondary"
              disabled={refreshing}
              onClick={() => {
                setCommand((old) => ({
                  ...old,
                  review: false,
                  notice: "",
                  revision: request.revision,
                }));
                intent.current = undefined;
              }}
            >
              I’ve reviewed the latest state
            </Button>
          )}
        </div>
      )}
      {!selected ? (
        <p className="text-sm text-slate-500">
          No workflow actions are currently available to you. Refresh the
          request after required work or responsibility changes.
        </p>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selected || !reason.trim() || review || saving) return;
            const payload = {
              action: selected,
              reason: reason.trim(),
              expectedRevision: request.revision,
            };
            const signature = JSON.stringify(payload);
            if (intent.current?.signature !== signature)
              intent.current = {
                signature,
                body: { ...payload, idempotencyKey: crypto.randomUUID() },
              };
            try {
              await dispatch(
                commandChangeRequest({
                  projectId,
                  requestId: request.id,
                  body: intent.current.body,
                }),
              ).unwrap();
              setCommand({ action: "", reason: "", notice: "", review: false });
              intent.current = undefined;
              await dispatch(
                loadChangeRequest({ projectId, requestId: request.id }),
              );
            } catch (error) {
              const code =
                typeof error === "object" && error && "code" in error
                  ? String(error.code)
                  : "";
              const recovery = requestRecovery(code);
              setCommand((old) => ({
                ...old,
                notice:
                  recovery ??
                  userMessage(
                    error,
                    "We couldn’t confirm this action. Your explanation is retained; retry the unchanged action to confirm its outcome.",
                  ),
              }));
              if (recovery) {
                setCommand((old) => ({ ...old, review: true }));
                setRefreshing(true);
                await dispatch(
                  loadChangeRequest({ projectId, requestId: request.id }),
                );
                setRefreshing(false);
              }
            }
          }}
        >
          <p className="m-0 text-sm text-slate-600">
            Choose a decision and explain why. A solution returns one reportee
            at a time. Only the original requester accepts the final solution.
            These actions do not complete task work.
          </p>
          <fieldset className="grid gap-2" disabled={saving}>
            <legend className="mb-2 text-xs font-medium text-slate-500">
              Available actions
            </legend>
            {choices.map((value) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm ${selected === value ? "border-emerald-700 bg-emerald-50 text-emerald-950" : "border-slate-200 bg-white text-slate-700"}`}
              >
                <input
                  className="mt-1 h-4 w-4 shrink-0 accent-emerald-800"
                  style={{ width: 16, minHeight: 16, padding: 0 }}
                  type="radio"
                  name={`request-action-${request.id}`}
                  value={value}
                  checked={selected === value}
                  onChange={() => setAction(value)}
                />
                {requestActionLabels[value]}
              </label>
            ))}
          </fieldset>
          <label className="grid gap-2 text-sm">
            Explanation
            <Textarea
              required
              maxLength={10000}
              disabled={saving}
              placeholder="Explain your decision for the next participant…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <Button
            type="submit"
            variant={selected === "CLOSE" ? "danger" : "primary"}
            disabled={saving || review || !reason.trim()}
          >
            {decodeDisplayText(
              saving ? "Saving action…" : requestActionLabels[selected],
            )}
          </Button>
        </form>
      )}
    </section>
  );
}
