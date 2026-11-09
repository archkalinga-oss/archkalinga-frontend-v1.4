"use client";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { SubmissionEvidencePreview } from "@/features/documents/SubmissionEvidencePreview";
import { submissionOutcome } from "./checklist-workflow";
import { userMessage } from "@/shared/lib/user-message";
import { displayDateTime } from "@/shared/lib/display-format";
import { useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { downloadDocumentVersion } from "@/features/documents/documentThunks";
import {
  loadChecklistHistory,
  loadSubmissionDetails,
  saveReviewNote,
} from "./taskManagementThunks";
import type { Checklist } from "./taskTypes";
export function ChecklistHistory({
  item,
  canReview,
  compact = false,
}: {
  item: Checklist;
  canReview: boolean;
  compact?: boolean;
}) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tasks);
  const [note, setNote] = useState("");
  const retry = useRef<{ note: string; key: string }>(undefined);
  const history = state.history.filter(
    (entry) => entry.checklistItemId === item.id,
  );
  const ordered = history.toSorted((a, b) => b.attemptNumber - a.attemptNumber);
  const visible = compact ? ordered.slice(0, 1) : ordered;
  const task = state.entities[item.taskId];
  const actorName = (userId: string | null, fallback: string) =>
    task?.assignees?.find((person) => person.id === userId)?.displayName ??
    (task?.reportee?.id === userId ? task.reportee.displayName : undefined) ??
    (task?.reporteeUserId === userId
      ? state.members?.items.find(
          (member) => member.membershipId === task.reporteeMembershipId,
        )?.displayName
      : undefined) ??
    fallback;
  const loading = state.historyItemId !== item.id || state.historyLoading;
  const error =
    state.historyItemId === item.id ? state.historyError : undefined;
  return (
    <section className="grid gap-4">
      <h2 className="m-0 text-base">
        {compact
          ? ordered[0]?.outcome === "REJECTED"
            ? "Returned submission"
            : "Latest submission"
          : "Submission and review history"}
      </h2>
      {loading && (
        <p role="status" className="text-sm text-slate-500">
          Loading submission history…
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800"
        >
          {userMessage(error, "Submission history could not load.")}{" "}
          <Button
            variant="ghost"
            onClick={() =>
              void dispatch(
                loadChecklistHistory({
                  projectId: item.projectId,
                  itemId: item.id,
                }),
              )
            }
          >
            Retry history
          </Button>
        </div>
      )}
      {visible.map((submission, index) => (
        <Collapsible
          key={submission.id}
          defaultOpen={
            index === 0 && (!compact || submission.outcome === "PENDING")
          }
          className="rounded-xl border border-slate-200 bg-white"
        >
          <CollapsibleTrigger className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl p-4 text-left text-sm font-semibold hover:bg-slate-50">
            Submission {submission.attemptNumber}
            {index === 0 && submission.outcome === "PENDING"
              ? " · Current submission"
              : ""}
            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium">
              {submissionOutcome(submission.outcome)}
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <article className="grid gap-3 border-t border-slate-100 p-4">
              <p className="m-0 text-xs text-slate-500">
                Submitted by{" "}
                {actorName(submission.submittedByUserId, "an assignee")} ·{" "}
                {displayDateTime(submission.createdAt)}
              </p>
              {submission.decidedAt && (
                <p className="m-0 text-xs text-slate-500">
                  {submission.outcome === "WITHDRAWN"
                    ? "Withdrawn by"
                    : submission.outcome === "REJECTED"
                      ? "Changes requested by"
                      : "Accepted by"}{" "}
                  {actorName(
                    submission.decidedByUserId,
                    submission.outcome === "WITHDRAWN"
                      ? "an assignee"
                      : "the reportee",
                  )}{" "}
                  · {displayDateTime(submission.decidedAt)}
                </p>
              )}
              {submission.note && (
                <p className="whitespace-pre-wrap text-sm">{submission.note}</p>
              )}
              {submission.decisionReason && (
                <p className="rounded-lg bg-blue-50 p-3 text-xs">
                  {submission.outcome === "REJECTED"
                    ? "Requested corrections"
                    : submission.outcome === "WITHDRAWN"
                      ? "Withdrawal note"
                      : "Review note"}
                  : {submission.decisionReason}
                </p>
              )}
              {!!submission.evidence.length && (
                <h4 className="mb-0 text-xs font-semibold">
                  Submitted outputs · captured at submission
                </h4>
              )}
              {submission.evidence.map((file) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-3"
                  key={file.id}
                >
                  <span className="min-w-0 basis-full break-words text-xs sm:flex-1 sm:basis-auto">
                    {file.displayName} ·{" "}
                    {file.fileName ?? "No file at submission"}
                  </span>
                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
                    {file.fileAvailable && file.attachmentId && (
                      <SubmissionEvidencePreview
                        projectId={item.projectId}
                        attachmentId={file.attachmentId}
                        name={file.fileName ?? file.displayName}
                      />
                    )}
                    <Button
                      variant="secondary"
                      disabled={!file.fileAvailable || !file.attachmentId}
                      onClick={() => {
                        if (file.attachmentId)
                          void dispatch(
                            downloadDocumentVersion({
                              projectId: item.projectId,
                              id: file.attachmentId,
                              fileName: file.fileName ?? file.displayName,
                            }),
                          );
                      }}
                    >
                      Download evidence
                    </Button>
                  </div>
                </div>
              ))}
              {!!submission.notes.length && (
                <h4 className="mb-0 text-xs font-semibold">
                  Notes captured with submission
                </h4>
              )}
              {submission.notes.map((snapshot) => (
                <div
                  key={snapshot.id}
                  className="rounded-lg bg-slate-50 p-3 text-xs"
                >
                  <p className="m-0">
                    {snapshot.deleted ? "Note removed" : snapshot.body}
                  </p>
                  <small className="text-slate-400">
                    Revision {snapshot.revisionNumber} ·{" "}
                    {displayDateTime(snapshot.createdAt)}
                  </small>
                </div>
              ))}
              <div className="flex gap-2">
                {submission.evidence.length >= 100 && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      void dispatch(
                        loadSubmissionDetails({
                          projectId: item.projectId,
                          itemId: item.id,
                          submissionId: submission.id,
                          kind: "evidence",
                          offset: submission.evidence.length,
                        }),
                      )
                    }
                  >
                    More evidence
                  </Button>
                )}
                {submission.notes.length >= 100 && (
                  <Button
                    variant="ghost"
                    onClick={() =>
                      void dispatch(
                        loadSubmissionDetails({
                          projectId: item.projectId,
                          itemId: item.id,
                          submissionId: submission.id,
                          kind: "notes",
                          offset: submission.notes.length,
                        }),
                      )
                    }
                  >
                    More notes
                  </Button>
                )}
              </div>
            </article>
          </CollapsibleContent>
        </Collapsible>
      ))}
      {canReview && !compact && item.effectiveStage === "IN_REVIEW" && (
        <Collapsible className="rounded-lg border border-slate-200 p-3">
          <CollapsibleTrigger className="cursor-pointer text-sm font-medium">
            Add a review note
          </CollapsibleTrigger>
          <CollapsibleContent keepMounted>
            <form
              className="grid gap-3 rounded-lg border border-slate-200 p-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (retry.current?.note !== note)
                  retry.current = { note, key: crypto.randomUUID() };
                try {
                  await dispatch(
                    saveReviewNote({
                      projectId: item.projectId,
                      itemId: item.id,
                      body: {
                        body: note,
                        expectedRevision: item.revision,
                        idempotencyKey: retry.current.key,
                      },
                    }),
                  ).unwrap();
                  setNote("");
                } catch {
                  /* Keep the review note after a denial. */
                }
              }}
            >
              <label className="grid gap-2 text-xs">
                Add review note
                <Textarea
                  required
                  maxLength={10000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <Button type="submit" disabled={state.saving || !note.trim()}>
                Save review note
              </Button>
            </form>
          </CollapsibleContent>
        </Collapsible>
      )}
      {!loading && !error && history.length === 0 && (
        <p className="text-sm text-slate-500">
          No submissions yet. Submit completed work to start its review history.
        </p>
      )}
      {!compact && history.length > 0 && history.length % 30 === 0 && (
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadChecklistHistory({
                projectId: item.projectId,
                itemId: item.id,
                offset: history.length,
              }),
            )
          }
        >
          More attempts
        </Button>
      )}
      {state.submissionDetails && (
        <div className="rounded-lg border border-slate-200 p-4">
          <h3 className="text-sm">Additional captured records</h3>
          {state.submissionDetails.length === 0 && (
            <p className="text-xs text-slate-500">
              No additional records returned.
            </p>
          )}
          {state.submissionDetails.map((row) => (
            <p key={row.id} className="text-xs">
              {"displayName" in row
                ? `${row.displayName} · ${row.fileName ?? "No file"}`
                : row.deleted
                  ? "Note removed"
                  : row.body}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
