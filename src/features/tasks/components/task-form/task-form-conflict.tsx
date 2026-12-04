"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { RichContent } from "@/shared/components/rich-content";
import { Button } from "@/shared/ui/button";

import type { TaskFormSnapshot } from "../../api/task-form-adapter";
export function TaskFormConflict({
  conflicted,
  latest,
  reloadLatest,
}: {
  conflicted: boolean;
  latest: TaskFormSnapshot | undefined;
  reloadLatest: () => void;
}) {
  return (
    <>
      {conflicted && (
        <div role="alert">
          <p>
            The task changed since you opened it. Your draft is retained.
            Compare the latest version before starting again; saving is blocked
            to prevent overwriting someone else’s work.
          </p>
          {latest && (
            <>
              <section className="grid gap-2 rounded border p-3 text-sm">
                <h3>Latest saved task</h3>
                <p>{decodeDisplayText(latest.task.title)}</p>
                <RichContent value={latest.task.description} />
                <p>
                  {latest.task.assigneeUserIds.length} assignees ·{" "}
                  {latest.checklists.length} checklist items ·{" "}
                  {latest.starterDocuments.length} input documents
                </p>
                <p>
                  Checklist:{" "}
                  {decodeDisplayText(
                    latest.checklists.map((row) => row.title).join(", ") ||
                      "None",
                  )}
                </p>
                <p>
                  Documents:{" "}
                  {decodeDisplayText(
                    latest.starterDocuments.map((row) => row.name).join(", ") ||
                      "None",
                  )}
                </p>
                <p>
                  Your changes remain in the form. Copy any changes you want to
                  reapply before loading this version.
                </p>
              </section>
              <Button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Discard your draft and load the latest task?",
                    )
                  )
                    reloadLatest();
                }}
              >
                Discard draft and load latest
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
}
