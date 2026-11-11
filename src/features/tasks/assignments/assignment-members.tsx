"use client";
import { isPeopleQueryValid } from "@/shared/lib/people-search";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadAssignmentMembers } from "../taskThunks";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { userMessage } from "@/shared/lib/user-message";
import {
  searchAssignmentCandidates,
  loadAssignmentRequests,
  assignmentScope,
} from "./assignmentThunks";
import { assignmentStatusLabel } from "./assignmentSlice";
import { Checkbox } from "@/shared/ui/checkbox";
export function useAssignmentMembers(projectId: string) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.tasks);
  useEffect(() => {
    const pending = dispatch(loadAssignmentMembers(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, state.version]);
  return {
    data: state.members?.items,
    isPending: !state.members,
    isError: !!state.memberError,
  };
}
export function useAssignmentRequests(
  projectId: string,
  taskId?: string,
  enabled = true,
) {
  const dispatch = useAppDispatch();
  const version = useAppSelector((s) => s.tasks.version);
  const notificationRead = useAppSelector(
    (s) => s.collaboration.notificationRequest,
  );
  const list = useAppSelector(
    (s) => s.assignments.requests[assignmentScope({ projectId, taskId })],
  );
  useEffect(() => {
    if (!enabled) return;
    void dispatch(loadAssignmentRequests({ projectId, taskId }));
  }, [dispatch, projectId, taskId, version, enabled, notificationRead]);
  return list;
}
export function AssignmentFields({
  projectId,
  taskId,
  value,
  onChange,
}: {
  projectId: string;
  taskId?: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const dispatch = useAppDispatch();
  const workspaceId = useAppSelector((s) =>
    s.projects.current?.id === projectId
      ? s.projects.current.workspaceId
      : s.projects.workspaceId,
  );
  const state = useAppSelector((s) => s.assignments);
  const [search, setSearch] = useState("");
  const requests = useAssignmentRequests(projectId, taskId, !!taskId);
  const query = search.trim();
  const validQuery = isPeopleQueryValid(query);
  const currentSearch =
    validQuery && state.searchKey === `${workspaceId}:${query}`;
  const visible = currentSearch ? state.candidates : [];
  const loading =
    validQuery && !!workspaceId && (!currentSearch || state.loading);
  useEffect(() => {
    if (!workspaceId || !validQuery) return;
    let pending: { abort: () => void } | undefined;
    const timer = setTimeout(() => {
      pending = dispatch(
        searchAssignmentCandidates({ workspaceId, search: query }),
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      pending?.abort();
    };
  }, [dispatch, workspaceId, query, validQuery]);
  return (
    <section className="grid gap-4">
      <label className="grid gap-2">
        Search people across the app
        <Input
          type="search"
          maxLength={80}
          aria-label="Search people across the app"
          placeholder="Search public profiles by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <p className="text-sm text-slate-600">
        New selections receive a request marked Pending acceptance, including
        when you select yourself. Membership invitations are separate and must
        be accepted before saving an assignment.
      </p>
      <div className="flex flex-wrap gap-2" aria-label="Selected people">
        {value.map((id) => {
          const request = requests?.items.find((r) => r.userId === id);
          const status =
            request && ["PENDING", "ACCEPTED"].includes(request.status)
              ? assignmentStatusLabel(request.status)
              : "Pending acceptance after saving";
          return (
            <Button
              type="button"
              variant="secondary"
              key={id}
              onClick={() => onChange(value.filter((v) => v !== id))}
              aria-label={`Remove ${state.names[id] ?? "selected person"}`}
            >
              {state.names[id] ?? "Selected person"} · {status} ×
            </Button>
          );
        })}
      </div>
      {!workspaceId && <p role="alert">Choose a workspace to search people.</p>}
      {!validQuery && (
        <p role="status">
          Enter at least two characters to search public profiles.
        </p>
      )}
      {loading && <p role="status">Searching public profiles…</p>}
      {currentSearch && state.error && (
        <p role="alert">
          {userMessage(
            state.error,
            "People search is unavailable. Check that workspace discovery is enabled.",
          )}{" "}
          <Link
            href="/settings/access"
            target="_blank"
            rel="noopener noreferrer"
          >
            Workspace discovery settings (opens a new tab)
          </Link>{" "}
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              void dispatch(
                searchAssignmentCandidates({ workspaceId, search: query }),
              )
            }
          >
            Retry search
          </Button>
        </p>
      )}
      {taskId && requests?.error && (
        <p role="alert">
          Assignment status could not load. Existing selections are retained.
        </p>
      )}
      {!loading && currentSearch && !state.error && !visible.length && (
        <p role="status">
          No matching public profiles. The person must enable profile discovery.
        </p>
      )}
      <div className="grid max-h-72 gap-2 overflow-y-auto">
        {visible.map((person) => (
          <label
            key={person.id}
            className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm"
          >
            <Checkbox
              checked={value.includes(person.id)}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...new Set([...value, person.id])]
                    : value.filter((id) => id !== person.id),
                )
              }
            />
            <span>
              {person.displayName}
              <small className="block text-slate-500">
                {[person.profession, person.specialty]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </span>
          </label>
        ))}
      </div>
      {currentSearch && state.hasMore && (
        <Button
          type="button"
          variant="secondary"
          disabled={loading}
          onClick={() =>
            void dispatch(
              searchAssignmentCandidates({
                workspaceId,
                search: query,
                offset: state.candidates.length,
              }),
            )
          }
        >
          More people
        </Button>
      )}
      <p className="text-sm text-slate-600">
        If membership is required, ask a project manager to send the appropriate
        workspace and project invitations. Selecting a person does not invite
        them or accept responsibility on their behalf.
      </p>
    </section>
  );
}

export function ReporteeField({
  projectId,
  value,
  onChange,
}: {
  projectId: string;
  value?: string;
  onChange: (id: string | undefined) => void;
}) {
  const members = useAssignmentMembers(projectId);
  return (
    <label className="grid gap-2">
      Owning reportee
      <select
        className="rounded border p-2"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="" disabled={!!value}>
          Use the default reportee
        </option>
        {value &&
          !members.data?.some((member) => member.membershipId === value) && (
            <option value={value}>Current reportee (unavailable)</option>
          )}
        {members.data?.map((member) => (
          <option key={member.membershipId} value={member.membershipId}>
            {member.displayName}
          </option>
        ))}
      </select>
      <span className="text-xs text-slate-500">
        Changing ownership is validated by the backend when you save.
      </span>
    </label>
  );
}
