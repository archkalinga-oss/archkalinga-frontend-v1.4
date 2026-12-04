"use client";
import { formatLabel } from "@/shared/lib/normalize-text";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";
import {
  createStatus,
  deleteStatus,
  updateStatus,
} from "../thunks/project-settings-thunks";
export function ProjectStatuses({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.projects);
  const [name, setName] = useState("");
  const [stage, setStage] = useState<"TODO" | "IN_PROGRESS">("TODO");
  const [editing, setEditing] = useState<string>();
  const statuses = state.current?.statuses ?? [];
  const selected = statuses.find((status) => status.id === editing);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className="divide-y rounded-xl border border-slate-200 bg-white">
        {statuses.map((status) => (
          <article
            key={status.id}
            className="flex items-center justify-between gap-2 p-4"
          >
            <div>
              <strong className="text-sm">{formatLabel(status.name)}</strong>
              <p className="text-xs text-slate-400">
                {formatLabel(status.stage)} ·{" "}
                {status.canonical ? "Canonical" : "Custom"}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                disabled={status.canonical}
                onClick={() => {
                  setEditing(status.id);
                  setName(status.name);
                }}
              >
                Edit
              </Button>
              <Button
                variant="danger"
                disabled={state.saving || status.canonical}
                onClick={() =>
                  void dispatch(
                    deleteStatus({
                      projectId,
                      id: status.id,
                      body: { expectedRevision: status.revision },
                    }),
                  )
                }
              >
                Delete
              </Button>
            </div>
          </article>
        ))}
      </section>
      <form
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            if (selected)
              await dispatch(
                updateStatus({
                  projectId,
                  id: selected.id,
                  body: { name, expectedRevision: selected.revision },
                }),
              ).unwrap();
            else
              await dispatch(
                createStatus({ projectId, body: { name, stage } }),
              ).unwrap();
            setEditing(undefined);
            setName("");
          } catch {
            /* Preserve status draft. */
          }
        }}
      >
        <h2 className="m-0 text-base">
          {selected ? "Edit active column" : "Add active column"}
        </h2>
        <label className="grid gap-2 text-xs">
          Column name
          <Input
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {!selected && (
          <label className="grid gap-2 text-xs">
            Active stage
            <SelectField
              value={stage}
              onValueChange={(next) => setStage(next as typeof stage)}
              aria-label="Stage"
              options={[
                { value: "TODO", label: "To do" },
                { value: "IN_PROGRESS", label: "In progress" },
              ]}
            />
          </label>
        )}
        <p className="text-xs text-slate-500">
          Review and Done reflect your team’s review process. Progress updates
          automatically as work is completed.
        </p>
        <div className="flex gap-2">
          <Button type="submit" disabled={state.saving}>
            Save column
          </Button>
          {selected && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(undefined);
                setName("");
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
