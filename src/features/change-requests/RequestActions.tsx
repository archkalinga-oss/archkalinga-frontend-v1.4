"use client";
import { SelectField } from "@/shared/ui/select-field";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { RichContentField } from "@/shared/components/rich-content";
import { loadProjectMembers } from "@/features/projects/projectThunks";
import { commandChangeRequest } from "./requestThunks";
import type { operations } from "@/shared/api/schema";
type Command =
  operations["ChangeRequestsController_command"]["requestBody"]["content"]["application/json"];
export function RequestActions({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const retryKey = useRetryKey();
  const state = useAppSelector((s) => s.requests);
  const members = useAppSelector((s) => s.projects.members);
  const detail = state.detail!;
  const [action, setAction] = useState<Command["action"]>("REVIEW");
  const [decision, setDecision] = useState<
    "APPROVED" | "REJECTED" | "RETURNED_FOR_REVISION" | "CANCELLED"
  >("APPROVED");
  const [reason, setReason] = useState("");
  const [proposal, setProposal] = useState(detail.proposedChanges);
  const [reviewer, setReviewer] = useState("");
  const choices = (
    [
      ["REVIEW", detail.capabilities.review],
      ["RESOLVE", detail.capabilities.resolve],
      ["REOPEN", detail.capabilities.reopen],
      ["ESCALATE", detail.capabilities.escalate],
      [
        "ASSIGN_REVIEWER",
        detail.capabilities.resolve &&
          ["NEW", "UNDER_REVIEW", "ESCALATED"].includes(detail.status),
      ],
      ["SUBMIT_REVISION", detail.status === "RETURNED_FOR_REVISION"],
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
          expectedRevision: detail.revision,
          reason,
          idempotencyKey: retryKey({
            requestId: detail.id,
            revision: detail.revision,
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
            if (decision === "CANCELLED") return;
            body = { ...common, action: selected, decision };
            break;
          case "RESOLVE":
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
            commandChangeRequest({ projectId, requestId: detail.id, body }),
          ).unwrap();
          setReason("");
        } catch {
          /* Keep the command draft and retry key. */
        }
      }}
    >
      <label className="grid gap-2 text-xs">
        Action
        <SelectField
          value={selected}
          onValueChange={(next) => setAction(next as Command["action"])}
          aria-label="Action"
          options={choices.map(([name]) => ({
            value: name,
            label: name.replaceAll("_", " "),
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
              "APPROVED",
              "REJECTED",
              "RETURNED_FOR_REVISION",
              ...(selected === "RESOLVE" ? ["CANCELLED"] : []),
            ].map((value) => ({ value: value, label: value }))}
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
      <Button type="submit" disabled={state.saving}>
        Submit action
      </Button>
    </form>
  );
}
