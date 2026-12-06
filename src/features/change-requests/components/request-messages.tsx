"use client";
import { useRequestParticipantName } from "../hooks/use-request-participant-name";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { useRequestDraftSession } from "../hooks/use-request-draft-session";
import { RichContent } from "@/shared/components/rich-content";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import {
  downloadRequestAttachment,
  editRequestMessage,
  loadRequestMessages,
  sendRequestMessage,
  loadChangeRequest,
} from "../thunks/request-thunks";
type RequestMessagesProps = {
  projectId: string;
  requestId: string;
};
export function RequestMessages(props: RequestMessagesProps) {
  return (
    <RequestMessagesSession
      key={`${props.projectId}:${props.requestId}`}
      {...props}
    />
  );
}
function RequestMessagesSession({
  projectId,
  requestId,
}: RequestMessagesProps) {
  const dispatch = useAppDispatch();
  const person = useRequestParticipantName();
  const retryKey = useRetryKey();
  const state = useAppSelector((s) => s.requests);
  const userId = useAppSelector((s) => s.identity.profile?.id);
  const { message, setMessage } = useRequestDraftSession();
  const { body, file, editing } = message;
  const setBody = (body: string) => setMessage((old) => ({ ...old, body }));
  const setFile = (file: File | undefined) =>
    setMessage((old) => ({ ...old, file }));
  const setEditing = (editing: string | undefined) =>
    setMessage((old) => ({ ...old, editing }));
  const [fileError, setFileError] = useState("");
  const finalized = ["RESOLVED", "CLOSED"].includes(state.detail?.status ?? "");
  const selected = state.messages.find(
    (message) => message.id === editing && !message.deletedAt,
  );
  useEffect(() => {
    const pending = dispatch(loadRequestMessages({ projectId, requestId }));
    return () => pending.abort();
  }, [dispatch, projectId, requestId, state.version]);
  return (
    <section className="mt-6 grid gap-4">
      <h2 className="m-0 text-base font-semibold">Discussion & files</h2>
      <p className="m-0 text-sm text-slate-500">
        Discuss the proposal here. Workflow decisions are recorded separately in
        History.
      </p>
      {state.messages
        .filter((message) => !message.deletedAt)
        .map((message) => (
          <article
            key={message.id}
            className="rounded-lg border border-slate-200 p-4"
          >
            <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-slate-800">
                {decodeDisplayText(person(message.authorUserId))}
              </strong>
              <time
                className="text-xs text-slate-500"
                dateTime={message.createdAt}
              >
                {new Date(message.createdAt).toLocaleString()}
              </time>
            </header>
            <RichContent value={message.body ?? ""} />
            {message.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 p-3"
              >
                <span className="text-xs">
                  {decodeDisplayText(attachment.fileName)} ·{" "}
                  {new Intl.NumberFormat(undefined, {
                    maximumFractionDigits: 1,
                  }).format(attachment.byteSize / 1024)}{" "}
                  KB
                </span>
                <Button
                  variant="secondary"
                  disabled={!!attachment.tombstonedAt}
                  onClick={() =>
                    void dispatch(
                      downloadRequestAttachment({
                        projectId,
                        attachmentId: attachment.id,
                        fileName: attachment.fileName,
                      }),
                    )
                  }
                >
                  Download
                </Button>
              </div>
            ))}
            {message.authorUserId === userId && (
              <div className="mt-3 flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing(message.id);
                    setBody(message.body ?? "");
                    setFile(undefined);
                  }}
                >
                  Edit message
                </Button>
              </div>
            )}
          </article>
        ))}
      {state.messages.length > 0 && state.messages.length % 50 === 0 && (
        <Button
          variant="secondary"
          onClick={() =>
            void dispatch(
              loadRequestMessages({
                projectId,
                requestId,
                offset: state.messages.length,
              }),
            )
          }
        >
          More messages
        </Button>
      )}
      {finalized && (
        <p role="status" className="text-xs text-slate-500">
          Reopen this request before adding messages or files. Existing messages
          and attachments remain available.
        </p>
      )}
      <form
        className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if ((finalized && !selected) || (editing && !selected)) return;
          const idempotencyKey = retryKey({
            projectId,
            requestId,
            editing,
            revision: selected?.revision ?? state.detail?.revision,
            body,
            file: file
              ? {
                  name: file.name,
                  size: file.size,
                  modified: file.lastModified,
                }
              : null,
          });
          try {
            if (selected)
              await dispatch(
                editRequestMessage({
                  projectId,
                  requestId,
                  messageId: selected.id,
                  body: {
                    body,
                    expectedRevision: selected.revision,
                    idempotencyKey,
                  },
                }),
              ).unwrap();
            else if (state.detail)
              await dispatch(
                sendRequestMessage({
                  projectId,
                  requestId,
                  body: {
                    body,
                    expectedRevision: state.detail.revision,
                    idempotencyKey,
                  },
                  file,
                }),
              ).unwrap();
            setBody("");
            setFile(undefined);
            setEditing(undefined);
          } catch {
            setFileError(
              "The message was not confirmed. Review the refreshed request and conversation before retrying your preserved draft.",
            );
            await dispatch(loadChangeRequest({ projectId, requestId }));
          }
        }}
      >
        <label className="grid gap-2 text-xs">
          {selected ? "Edit message" : "New message"}
          <Textarea
            disabled={finalized && !selected}
            maxLength={20000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        {!selected && (
          <label className="grid gap-2 text-xs">
            Optional attachment
            <Input
              type="file"
              disabled={finalized}
              onChange={(e) => {
                const selectedFile = e.target.files?.[0];
                if (selectedFile && selectedFile.size > 10 * 1024 * 1024) {
                  setFileError("Attachments must be at most 10 MiB.");
                  return;
                }
                setFileError("");
                setFile(selectedFile);
              }}
            />
          </label>
        )}
        {file && (
          <p className="text-xs text-slate-500">
            Selected: {decodeDisplayText(file.name)}
          </p>
        )}
        {fileError && (
          <p role="alert" className="text-xs text-red-700">
            {decodeDisplayText(fileError)}
          </p>
        )}
        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={
              state.saving ||
              (!!editing && !selected) ||
              (finalized && !selected) ||
              (!body.trim() && !file) ||
              (!!fileError && fileError.includes("10 MiB"))
            }
          >
            {selected ? "Save message" : "Post message"}
          </Button>
          {selected && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(undefined);
                setBody("");
              }}
            >
              Cancel editing
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
