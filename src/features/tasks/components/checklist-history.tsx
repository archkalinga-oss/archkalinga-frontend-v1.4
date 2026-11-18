"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChecklistItem } from "../interfaces/task-types";
import {
  loadChecklistHistory,
  saveReviewNote,
} from "../thunks/task-management-thunks";
import { ChecklistSubmission } from "./task-detail/checklist-submission";
export function ChecklistHistory({
  item,
  canReview,
  compact = false,
}: {
  item: ChecklistItem;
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
  const selectedId = useSearchParams().get("submission");
  const selected = selectedId
    ? ordered.find((row) => row.id === selectedId)
    : undefined;
  const visible = compact
    ? selected
      ? [selected]
      : ordered.slice(0, 1)
    : ordered;
  useEffect(() => {
    if (
      selectedId &&
      !selected &&
      state.historyItemId === item.id &&
      state.historyHasMore &&
      !state.historyLoading &&
      !state.historyError
    ) {
      void dispatch(
        loadChecklistHistory({
          projectId: item.projectId,
          itemId: item.id,
          offset: history.length,
        }),
      );
    }
  }, [
    dispatch,
    selectedId,
    selected,
    item.id,
    item.projectId,
    state.historyItemId,
    state.historyHasMore,
    state.historyLoading,
    state.historyError,
    history.length,
  ]);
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
        {compact && selected
          ? "Selected submission"
          : compact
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
        <ChecklistSubmission
          key={`${submission.id}:${selectedId ?? ""}`}
          submission={submission}
          index={index}
          compact={compact}
          item={item}
          actorName={actorName}
        />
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
      {!compact && state.historyHasMore && (
        <Button
          variant="secondary"
          disabled={loading}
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
    </section>
  );
}
