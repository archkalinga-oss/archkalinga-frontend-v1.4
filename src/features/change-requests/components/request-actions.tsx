"use client";
import {
  requestActionLabels,
  requestDecisionLabels,
} from "../enums/change-request";
import { loadProjectMembers } from "@/features/projects/thunks/project-thunks";
import type { operations } from "@/shared/api/schema";
import { RichContentField } from "@/shared/components/rich-content";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { RootState } from "@/store/store";
import { useEffect, useState } from "react";
import { commandChangeRequest } from "../thunks/request-thunks";
type Command =
  operations["ChangeRequestsController_command"]["requestBody"]["content"]["application/json"];
export function RequestActions({
  projectId,
  request,
}: {
  projectId: string;
  request: NonNullable<RootState["requests"]["detail"]>;
}) {
  const dispatch = useAppDispatch();
  const retryKey = useRetryKey();
  const state = useAppSelector((s) => s.requests);
  const members = useAppSelector((s) => s.projects.members);
  const [action, setAction] = useState<Command["action"]>("REVIEW");
  const [decision, setDecision] = useState<
    "APPROVED" | "REJECTED" | "RETURNED_FOR_REVISION" | "CANCELLED" | ""
  >("");
  const [reason, setReason] = useState("");
  const [proposal, setProposal] = useState(request.proposedChanges);
  const [reviewer, setReviewer] = useState("");
  const choices = (
    [
      ["REVIEW", request.capabilities.review],
      ["RESOLVE", request.capabilities.resolve],
      ["REOPEN", request.capabilities.reopen],
      ["ESCALATE", request.capabilities.escalate],
      [
        "ASSIGN_REVIEWER",
        request.capabilities.resolve &&
          ["NEW", "UNDER_REVIEW", "ESCALATED"].includes(request.status),
      ],
      ["SUBMIT_REVISION", request.status === "RETURNED_FOR_REVISION"],
    ] as const
  ).filter(([, allowed]) => allowed);
  const selected = choices.some(([name]) => name === action)
    ? action
    : choices[0]?.[0];
  useEffect(() => {
    if (selected === "ASSIGN_REVIEWER") {
      const pending = dispatch(loadProjectMembers(projectId));
      return () => pending.abort();
    }
  }, [dispatch, projectId, selected]);
  if (!selected)
    return (
      <p className="text-xs text-slate-500">
        No actions are available for this request.
      </p>
    );
  return (
    <form
      className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const common = {
          expectedRevision: request.revision,
          reason,
          idempotencyKey: retryKey({
            requestId: request.id,
            revision: request.revision,
            selected,
            decision,
            reason,
            proposal,
            reviewer,
          }),
        };
        let body: Command;
        switch (selected) {
          case "ASSIGN_REVIEWER":
            body = { ...common, action: selected, reviewerUserId: reviewer };
            break;
          case "REVIEW":
            if (!decision || decision === "CANCELLED") return;
            body = { ...common, action: selected, decision };
            break;
          case "RESOLVE":
            if (!decision) return;
            body = { ...common, action: selected, decision };
            break;
          case "SUBMIT_REVISION":
            body = { ...common, action: selected, proposedChanges: proposal };
            break;
          default:
            body = { ...common, action: selected };
        }
        try {
          await dispatch(
            commandChangeRequest({ projectId, requestId: request.id, body }),
          ).unwrap();
          setReason("");
        } catch {
          /* Keep the command draft and retry key. */
        }
      }}
    >
      <p className="m-0 text-sm text-slate-600">
        {selected === "ASSIGN_REVIEWER"
          ? "Choose who should review this proposal, then explain the handoff."
          : selected === "REVIEW"
            ? "Record your review and explain what should happen next. The final decision is recorded separately by an authorized decision maker."
            : selected === "RESOLVE"
              ? "Record the final decision and explain it for everyone following this task."
              : selected === "SUBMIT_REVISION"
                ? "Update the proposal to address the feedback, then send the revised version for review."
                : "Explain why this request needs another handoff. Earlier decisions remain in its history."}
      </p>
      <label className="grid gap-2 text-xs">
        Action
        <SelectField
          value={selected}
          onValueChange={(next) => setAction(next as Command["action"])}
          aria-label="Action"
          options={choices.map(([name]) => ({
            value: name,
            label: requestActionLabels[name],
          }))}
        />
      </label>
      {(selected === "REVIEW" || selected === "RESOLVE") && (
        <label className="grid gap-2 text-xs">
          Decision
          <SelectField
            value={decision}
            onValueChange={(next) => setDecision(next as typeof decision)}
            aria-label="Decision"
            options={[
              { value: "", label: "Choose a decision", disabled: true },
              ...[
                "APPROVED",
                "REJECTED",
                "RETURNED_FOR_REVISION",
                ...(selected === "RESOLVE" ? ["CANCELLED"] : []),
              ].map((value) => ({
                value: value,
                label:
                  requestDecisionLabels[
                    value as keyof typeof requestDecisionLabels
                  ],
              })),
            ]}
          />
        </label>
      )}
      {selected === "ASSIGN_REVIEWER" && (
        <label className="grid gap-2 text-xs">
          Reviewer
          <SelectField
            required
            value={reviewer}
            onValueChange={(next) => setReviewer(next)}
            aria-label="Reviewer"
            options={[
              { value: "", label: "Choose active project member" },
              ...members
                .filter((m) => m.membership.active)
                .map((member) => ({
                  value: member.membership.userId,
                  label: member.displayName,
                })),
            ]}
          />
        </label>
      )}
      {selected === "SUBMIT_REVISION" && (
        <RichContentField
          label="Revised proposal"
          value={proposal}
          onChange={setProposal}
        />
      )}
      <label className="grid gap-2 text-xs">
        Reason
        <Textarea
          required
          maxLength={5000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <Button
        type="submit"
        disabled={
          state.saving ||
          !reason.trim() ||
          ((selected === "REVIEW" || selected === "RESOLVE") && !decision) ||
          (selected === "ASSIGN_REVIEWER" && !reviewer)
        }
      >
        {state.saving ? "Saving decision…" : requestActionLabels[selected]}
      </Button>
    </form>
  );
}
