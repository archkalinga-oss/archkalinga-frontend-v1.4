"use client";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadAssignmentMembers } from "../taskThunks";
import { Input } from "@/shared/ui/input";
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
export function AssignmentFields({
  projectId,
  value,
  onChange,
}: {
  projectId: string;
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const members = useAssignmentMembers(projectId);
  const [search, setSearch] = useState("");
  return (
    <section className="grid gap-4">
      <Input
        aria-label="Find eligible members"
        placeholder="Search members by name…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {members.isPending && <p role="status">Loading eligible members…</p>}
      {members.isError && (
        <p role="alert" className="text-red-700">
          Eligible members could not load. Your selections are retained.
        </p>
      )}
      <div className="grid max-h-72 gap-2 overflow-y-auto">
        {members.data
          ?.filter((m) =>
            m.displayName.toLowerCase().includes(search.toLowerCase()),
          )
          .map((member) => (
            <label
              key={member.membershipId}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm"
            >
              <Checkbox
                checked={value.includes(member.membershipId)}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...value, member.membershipId]
                      : value.filter((id) => id !== member.membershipId),
                  )
                }
              />
              {member.displayName}
            </label>
          ))}
      </div>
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
