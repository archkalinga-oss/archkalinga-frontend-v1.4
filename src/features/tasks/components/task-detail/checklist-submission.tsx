"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { SubmissionEvidencePreview } from "@/features/documents/components/submission-evidence-preview";
import { downloadDocumentVersion } from "@/features/documents/thunks/document-thunks";
import type { ChecklistItem } from "@/features/tasks/interfaces/task-types";
import { loadSubmissionDetails } from "@/features/tasks/thunks/task-management-thunks";
import { submissionOutcome } from "@/features/tasks/utils/checklist-workflow";
import { displayDateTime } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { RootState } from "@/store/store";
export function ChecklistSubmission({
  submission,
  index,
  compact,
  item,
  actorName,
}: {
  submission: RootState["tasks"]["history"][number];
  index: number;
  compact: boolean;
  item: ChecklistItem;
  actorName: (userId: string | null, fallback: string) => string;
}) {
  const dispatch = useAppDispatch();
  const loadingMore = useAppSelector(
    (s) =>
      s.tasks.submissionTarget === submission.id && !!s.tasks.submissionRequest,
  );
  const continuationError = useAppSelector((s) =>
    s.tasks.submissionTarget === submission.id
      ? s.tasks.submissionError
      : undefined,
  );
  const selected = useSearchParams().get("submission") === submission.id;
  const [open, setOpen] = useState(
    selected || (index === 0 && (!compact || submission.outcome === "PENDING")),
  );
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="rounded-xl border border-slate-200 bg-white"
    >
      <CollapsibleTrigger className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl p-4 text-left text-sm font-semibold hover:bg-slate-50">
        Submission {submission.attemptNumber}
        {index === 0 && submission.outcome === "PENDING"
          ? " · Current submission"
          : ""}
        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${submission.outcome === "ACCEPTED" ? "bg-emerald-50 text-emerald-800" : submission.outcome === "REJECTED" ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-700"}`}
        >
          {submissionOutcome(submission.outcome)}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <article className="grid gap-3 border-t border-slate-100 p-4">
          <p className="m-0 text-xs text-slate-500">
            Submitted by{" "}
            {decodeDisplayText(
              actorName(submission.submittedByUserId, "an assignee"),
            )}{" "}
            · {displayDateTime(submission.createdAt)}
          </p>
          {submission.decidedAt && (
            <p className="m-0 text-xs text-slate-500">
              {submission.outcome === "WITHDRAWN"
                ? "Withdrawn by"
                : submission.outcome === "REJECTED"
                  ? "Changes requested by"
                  : "Accepted by"}{" "}
              {decodeDisplayText(
                actorName(
                  submission.decidedByUserId,
                  submission.outcome === "WITHDRAWN"
                    ? "an assignee"
                    : "the reportee",
                ),
              )}{" "}
              · {displayDateTime(submission.decidedAt)}
            </p>
          )}
          {submission.note && (
            <p className="whitespace-pre-wrap text-sm">
              {normalizeText(submission.note)}
            </p>
          )}
          {submission.decisionReason && (
            <p className="rounded-lg bg-blue-50 p-3 text-xs">
              {submission.outcome === "REJECTED"
                ? "Requested corrections"
                : submission.outcome === "WITHDRAWN"
                  ? "Withdrawal note"
                  : "Review note"}
              : {normalizeText(submission.decisionReason)}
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
                {decodeDisplayText(file.displayName)} ·{" "}
                {decodeDisplayText(file.fileName ?? "No file at submission")}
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
                {snapshot.deleted
                  ? "Note removed"
                  : normalizeText(snapshot.body)}
              </p>
              <small className="text-slate-400">
                Revision {snapshot.revisionNumber} ·{" "}
                {displayDateTime(snapshot.createdAt)}
              </small>
            </div>
          ))}
          {continuationError && (
            <p role="alert" className="text-sm text-rose-700">
              More records could not load. Your current history is still shown;
              try again.
            </p>
          )}
          <div className="flex gap-2">
            {submission.evidencePage.nextOffset !== null && (
              <Button
                variant="ghost"
                disabled={loadingMore}
                onClick={() =>
                  void dispatch(
                    loadSubmissionDetails({
                      projectId: item.projectId,
                      itemId: item.id,
                      submissionId: submission.id,
                      kind: "evidence",
                      offset: submission.evidencePage.nextOffset ?? 0,
                    }),
                  )
                }
              >
                More evidence
              </Button>
            )}
            {submission.notesPage.nextOffset !== null && (
              <Button
                variant="ghost"
                disabled={loadingMore}
                onClick={() =>
                  void dispatch(
                    loadSubmissionDetails({
                      projectId: item.projectId,
                      itemId: item.id,
                      submissionId: submission.id,
                      kind: "notes",
                      offset: submission.notesPage.nextOffset ?? 0,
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
  );
}
