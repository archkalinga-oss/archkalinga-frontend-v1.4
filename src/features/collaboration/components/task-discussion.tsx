"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { displayDateTime } from "@/shared/lib/display-format";
import { userMessage } from "@/shared/lib/user-message";

import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useRef, useState } from "react";
import {
  addTaskComment,
  editTaskComment,
  loadCommentAuthors,
  loadTaskComments,
} from "../thunks/collaboration-thunks";
type TaskDiscussionProps = {
  projectId: string;
  taskId: string;
};
export function TaskDiscussion(props: TaskDiscussionProps) {
  return (
    <TaskDiscussionSession
      key={`${props.projectId}:${props.taskId}`}
      {...props}
    />
  );
}
function TaskDiscussionSession({ projectId, taskId }: TaskDiscussionProps) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.collaboration);
  const profile = useAppSelector((s) => s.identity.profile);
  const userId = profile?.id;
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<{ id: string; revision: number }>();
  const [parent, setParent] = useState<string>();
  const retry = useRef<{ body: string; key: string }>(undefined);
  useEffect(() => {
    const pending = dispatch(loadTaskComments({ projectId, taskId }));
    return () => pending.abort();
  }, [dispatch, projectId, taskId, state.version]);
  useEffect(() => {
    const request = dispatch(loadCommentAuthors(projectId));
    return () => request.abort();
  }, [dispatch, projectId, state.version]);

  return (
    <section className="grid gap-4">
      <h2 className="m-0 text-sm font-semibold">Discussion</h2>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {userMessage(
            state.error,
            "We couldn’t load the latest updates. Please try again.",
          )}
        </p>
      )}
      <form
        className="grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const intent = JSON.stringify({ body, parent });
          if (retry.current?.body !== intent)
            retry.current = { body: intent, key: crypto.randomUUID() };
          try {
            if (editing)
              await dispatch(
                editTaskComment({
                  projectId,
                  taskId,
                  id: editing.id,
                  body: { body, expectedRevision: editing.revision },
                }),
              ).unwrap();
            else
              await dispatch(
                addTaskComment({
                  projectId,
                  taskId,
                  body,
                  parentCommentId: parent,
                  idempotencyKey: retry.current.key,
                }),
              ).unwrap();
            setEditing(undefined);
            setBody("");
            setParent(undefined);
          } catch {
            /* Preserve a rejected draft and retry key. */
          }
        }}
      >
        <label className="grid gap-2 text-xs">
          {editing
            ? "Edit comment"
            : parent
              ? "Reply to comment"
              : "Add comment"}
          <Textarea
            required
            maxLength={10000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <div className="flex gap-2">
          <Button type="submit" disabled={state.saving || !body.trim()}>
            Save comment
          </Button>
          {parent && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setParent(undefined)}
            >
              Cancel reply
            </Button>
          )}
        </div>
      </form>
      {state.loading && (
        <p role="status" className="text-xs text-slate-400">
          Loading discussion…
        </p>
      )}
      {state.comments
        .filter((c) => !c.deletedAt)
        .map((comment) => (
          <article
            key={comment.id}
            className={`rounded-lg border border-slate-100 p-3 ${comment.parentCommentId ? "ml-5" : ""}`}
          >
            <div className="mb-2 flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600"
              >
                {decodeDisplayText(
                  (comment.authorUserId === userId
                    ? (profile?.displayName ?? "You")
                    : (state.authors[comment.authorUserId] ?? "Member")
                  )
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase(),
                )}
              </span>
              <span className="text-xs font-semibold text-slate-700">
                {decodeDisplayText(
                  comment.authorUserId === userId
                    ? "You"
                    : (state.authors[comment.authorUserId] ?? "Project member"),
                )}
              </span>
              {comment.parentCommentId && (
                <span className="text-xs text-slate-500">Reply</span>
              )}
            </div>
            <p className="m-0 whitespace-pre-wrap text-xs text-slate-600">
              {normalizeText(comment.body)}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <time className="text-[10px] text-slate-400">
                {displayDateTime(comment.createdAt)}
                {comment.updatedAt !== comment.createdAt && " · Edited"}
              </time>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setParent(comment.id)}
              >
                Reply
              </Button>
              {comment.authorUserId === userId && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={state.saving}
                  onClick={() => {
                    setEditing({ id: comment.id, revision: comment.revision });
                    setParent(undefined);
                    setBody(comment.body);
                  }}
                >
                  Edit
                </Button>
              )}
            </div>
          </article>
        ))}
      {state.comments.length > 0 && state.comments.length % 30 === 0 && (
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadTaskComments({
                projectId,
                taskId,
                offset: state.comments.length,
              }),
            )
          }
        >
          More comments
        </Button>
      )}
    </section>
  );
}
