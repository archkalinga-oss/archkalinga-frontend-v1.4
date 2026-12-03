"use client";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import type { components } from "@/shared/api/schema";
import { loadRequestActivity } from "../thunks/request-thunks";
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
  const members = useAppSelector((s) => s.projects.members);
  const user = useAppSelector((s) => s.identity.profile);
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
          className="rounded-lg border border-slate-200 p-3 text-sm"
          key={event.id}
        >
          <strong>
            {requestActionLabels[
              event.eventType.replace(
                "CHANGE_REQUEST_",
                "",
              ) as keyof typeof requestActionLabels
            ] ?? event.eventType.replaceAll("_", " ").toLowerCase()}
          </strong>
          <p>{event.reason ?? "Recorded request update"}</p>
          <p className="text-xs text-slate-500">
            {event.actorUserId === user?.id
              ? `${user.displayName} (you)`
              : (members.find((m) => m.membership.userId === event.actorUserId)
                  ?.displayName ?? "Participant unavailable")}{" "}
            · <time>{new Date(event.createdAt).toLocaleString()}</time>
          </p>
        </article>
      ))}
      {loading && <p role="status">Loading activity…</p>}
      {error && <p role="alert">{error}</p>}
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
