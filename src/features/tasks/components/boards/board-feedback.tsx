"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { loadChecklistBoard } from "@/features/tasks/thunks/task-thunks";
import { Feedback } from "@/shared/components/feedback";
import { Button } from "@/shared/ui/button";
import { useAppDispatch } from "@/store/hooks";
import { Inbox } from "lucide-react";

import type { RootState } from "@/store/store";
import type { Dispatch, SetStateAction } from "react";
import type { BoardFeedback as FeedbackValue } from "../../interfaces/board";
export function BoardFeedback({
  projectId,
  board,
  feedback,
  setFeedback,
  ready,
  matchCount,
  filtered,
  clearFilters: onClearFilters,
}: {
  projectId: string;
  board: RootState["tasks"]["board"];
  feedback: FeedbackValue | undefined;
  setFeedback: Dispatch<SetStateAction<FeedbackValue | undefined>>;
  ready: boolean;
  matchCount: number;
  filtered: boolean;
  clearFilters: () => void;
}) {
  const dispatch = useAppDispatch();
  return (
    <>
      {board.error && (
        <Feedback
          message={board.error}
          fallback="Your board couldn’t be loaded. Try refreshing it."
          busy={board.loading}
          onRetry={() => void dispatch(loadChecklistBoard({ projectId }))}
        />
      )}
      {feedback && !feedback.error && (
        <p
          role="status"
          className="pointer-events-none fixed right-4 bottom-4 z-40 max-w-[min(23rem,calc(100vw-2rem))] rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-emerald-900 shadow-lg"
        >
          {decodeDisplayText(feedback.text)}
        </p>
      )}
      {feedback?.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
        >
          <p className="text-rose-800">{decodeDisplayText(feedback.text)}</p>
          <Button
            variant="secondary"
            disabled={board.loading}
            onClick={async () => {
              const result = await dispatch(loadChecklistBoard({ projectId }));
              if (loadChecklistBoard.fulfilled.match(result))
                setFeedback(undefined);
            }}
          >
            Refresh board
          </Button>
        </div>
      )}
      {ready && !matchCount && !board.loading && !board.error && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Inbox size={22} className="text-slate-500" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-medium text-slate-800">
              {filtered
                ? "No checklists match these filters"
                : "No checklists on this board yet"}
            </p>
            <p className="text-sm text-slate-600">
              {board.hasMore
                ? "Load more checklist work to search the remaining pages."
                : filtered
                  ? "Clear the filters to see all checklist work."
                  : "Checklists will appear here as they’re added to project tasks."}
            </p>
          </div>
          {filtered && (
            <Button variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      )}
    </>
  );
}
