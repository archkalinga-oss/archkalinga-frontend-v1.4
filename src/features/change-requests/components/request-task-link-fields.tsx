"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { loadRequestTaskOptions } from "../thunks/request-thunks";
import type { components } from "@/shared/api/schema";
export type RequestTaskLink = {
  relatedChangeRequestId: string;
  requiredForResolution: boolean;
};
export function RequestTaskLinkFields({
  projectId,
  value,
  onChange,
  locked = false,
}: {
  projectId: string;
  value?: RequestTaskLink;
  onChange: (value: RequestTaskLink | undefined) => void;
  locked?: boolean;
}) {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((s) => s.identity.profile?.id);
  const [enabled, setEnabled] = useState(!!value);
  const [rows, setRows] = useState<
    components["schemas"]["ChangeRequestsController_list"]["items"]
  >([]);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled || locked) return;
    const pending = dispatch(loadRequestTaskOptions({ projectId, offset }));
    let active = true;
    pending
      .unwrap()
      .then((page) => {
        if (active) {
          setRows((old) => (offset ? [...old, ...page.items] : page.items));
          setHasMore(page.hasMore);
          setError("");
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Requests could not load. Close and reopen the link section to retry.",
          );
      });
    return () => {
      active = false;
      pending.abort();
    };
  }, [dispatch, projectId, enabled, locked, offset]);
  const choices = rows.filter(
    (row) =>
      row.currentResponsibleUserId === userId &&
      ["OPEN", "ESCALATED", "AWAITING_WORK"].includes(row.status),
  );
  if (locked && value)
    return (
      <section
        className="rounded-lg border border-slate-200 p-3 text-sm"
        aria-label="Change request link"
      >
        <p>
          This task is linked to a change request ·{" "}
          {value.requiredForResolution
            ? "Required for resolution"
            : "Context only"}
          . The link cannot change after creation.
        </p>
        <Link
          className="text-emerald-800 underline"
          href={`/projects/${projectId}/change-requests/${value.relatedChangeRequestId}`}
        >
          Open related change request
        </Link>
      </section>
    );
  return (
    <section
      className="grid gap-3 rounded-lg border border-slate-200 p-3 text-sm"
      aria-label="Change request link"
    >
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={enabled}
          onChange={(e) => {
            setEnabled(e.target.checked);
            if (!e.target.checked) {
              onChange(undefined);
              setOffset(0);
              setRows([]);
              setHasMore(false);
            }
          }}
        />
        Link to a change request (optional)
      </label>
      {enabled && (
        <>
          <label className="grid gap-2">
            Related change request
            <SelectField
              required
              aria-label="Related change request"
              value={value?.relatedChangeRequestId ?? ""}
              onValueChange={(id) =>
                onChange(
                  id
                    ? {
                        relatedChangeRequestId: id,
                        requiredForResolution:
                          value?.requiredForResolution ?? false,
                      }
                    : undefined,
                )
              }
              options={[
                { value: "", label: "Choose a request", disabled: true },
                ...choices.map((row) => ({ value: row.id, label: row.title })),
              ]}
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              className="h-4 w-4"
              type="checkbox"
              checked={value?.requiredForResolution ?? false}
              disabled={!value}
              onChange={(e) => {
                if (value)
                  onChange({
                    ...value,
                    requiredForResolution: e.target.checked,
                  });
              }}
            />
            Required for resolution
          </label>
          <p className="m-0 text-xs text-slate-500">
            Only the current responsible reportee can attach work. Required
            tasks must complete through normal accepted execution; context tasks
            do not block a solution. Links are permanent after creation.
          </p>
          {error && <p role="alert">{normalizeText(error)}</p>}
          {hasMore && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => setOffset(rows.length)}
            >
              More requests
            </Button>
          )}
        </>
      )}
    </section>
  );
}
