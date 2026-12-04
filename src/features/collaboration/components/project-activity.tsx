"use client";
import { formatLabel } from "@/shared/lib/normalize-text";
import { userMessage } from "@/shared/lib/user-message";

import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import Link from "next/link";
import { useEffect } from "react";
import { loadProjectActivity } from "../thunks/collaboration-thunks";
export function ProjectActivity({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.collaboration);
  useEffect(() => {
    const pending = dispatch(loadProjectActivity({ projectId }));
    return () => pending.abort();
  }, [dispatch, projectId]);
  return (
    <>
      <PageHeading
        title="Project activity"
        description="Follow the latest changes across your project."
      />
      {state.error && (
        <p role="alert" className="text-red-700">
          {userMessage(
            state.error,
            "We couldn’t load the latest updates. Please try again.",
          )}
        </p>
      )}
      <div className="divide-y rounded-xl border border-slate-200 bg-white">
        {state.activity.map((event) => (
          <article key={event.id} className="flex justify-between gap-4 p-4">
            <div>
              <strong className="text-xs">
                {formatLabel(event.eventType)}
              </strong>
              {event.taskId && (
                <Link
                  className="ml-3 text-xs text-blue-600"
                  href={`/projects/${projectId}/tasks/${event.taskId}`}
                >
                  Open task
                </Link>
              )}
            </div>
            <time className="text-xs text-slate-400">
              {new Date(event.createdAt).toLocaleString()}
            </time>
          </article>
        ))}
        {!state.activity.length && !state.loading && (
          <p className="p-6 text-slate-500">No activity returned.</p>
        )}
      </div>
      {state.loading && <p>Loading activity…</p>}
      {state.activity.length > 0 && state.activity.length % 30 === 0 && (
        <Button
          onClick={() =>
            void dispatch(
              loadProjectActivity({ projectId, offset: state.activity.length }),
            )
          }
        >
          More activity
        </Button>
      )}
    </>
  );
}
