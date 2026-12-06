"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { formatLabel } from "@/shared/lib/normalize-text";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import type { components } from "@/shared/api/schema";
import { loadRequestActivity } from "../thunks/request-thunks";
import { useRequestParticipantName } from "../hooks/use-request-participant-name";
import { requestActionLabels } from "../enums/change-request";
export function RequestHistory({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  const dispatch = useAppDispatch();
  const version = useAppSelector((s) => s.requests.version);
  const person = useRequestParticipantName();
  const [offset, setOffset] = useState(0);
  const [events, setEvents] = useState<
    components["schemas"]["CollaborationController_activity"]
  >([]);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const pending = dispatch(loadRequestActivity({ projectId, offset }));
    pending
      .unwrap()
      .then((rows) => {
        if (!active) return;
        setEvents((old) =>
          offset
            ? [...old, ...rows.filter((row) => row.resourceId === requestId)]
            : rows.filter((row) => row.resourceId === requestId),
        );
        setError("");
        setMore(rows.length === 50);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setEvents([]);
          setError(
            "Request activity is unavailable with your current access. Conversation remains separate from the immutable activity log.",
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
      pending.abort();
    };
  }, [dispatch, projectId, requestId, offset, version]);
  return (
    <section className="grid gap-3" aria-label="Request activity">
      <h3>Decision and handoff history</h3>
      <p className="text-xs text-slate-500">
        Immutable project activity records the original decision explanations.
        Editing a conversation message does not change this history.
      </p>
      {events.map((event) => (
        <article
          className="relative ml-2 border-l-2 border-emerald-200 py-2 pl-5 text-sm before:absolute before:-left-[5px] before:top-4 before:h-2 before:w-2 before:rounded-full before:bg-emerald-700"
          key={event.id}
        >
          <strong>
            {requestActionLabels[
              event.eventType.replace(
                "CHANGE_REQUEST_",
                "",
              ) as keyof typeof requestActionLabels
            ] ?? formatLabel(event.eventType)}
          </strong>
          <p>{normalizeText(event.reason ?? "Recorded request update")}</p>
          <p className="text-xs text-slate-500">
            {decodeDisplayText(person(event.actorUserId))} ·{" "}
            <time>{new Date(event.createdAt).toLocaleString()}</time>
          </p>
        </article>
      ))}
      {loading && <p role="status">Loading activity…</p>}
      {error && <p role="alert">{normalizeText(error)}</p>}
      {!loading && !events.length && !error && (
        <p>No matching activity in the loaded page.</p>
      )}
      {more && (
        <Button variant="secondary" onClick={() => setOffset(offset + 50)}>
          Load older activity
        </Button>
      )}
    </section>
  );
}
