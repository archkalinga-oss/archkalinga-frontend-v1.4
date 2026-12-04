"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import type { TaskBundleInput } from "@/features/tasks/api/task-bundle-api";
import { loadTaskChoices } from "@/features/tasks/thunks/task-thunks";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useMemo, useState } from "react";
export function TaskSelect({
  projectId,
  value,
  onChange,
  label,
  required = true,
}: {
  projectId: string;
  value: string;
  onChange: (id: string) => void;
  label: string;
  required?: boolean;
}) {
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const dispatch = useAppDispatch();
  const query = useAppSelector((s) => s.tasks.choices[`${offset}:${search}`]);
  const version = useAppSelector((s) => s.tasks.version);
  const entities = useAppSelector((s) => s.tasks.entities);
  const data = useMemo(
    () => (query?.ids ?? []).map((id) => entities[id]),
    [query?.ids, entities],
  );
  useEffect(() => {
    const pending = dispatch(loadTaskChoices({ projectId, offset, search }));
    return () => pending.abort();
  }, [dispatch, projectId, offset, version, search]);

  return (
    <div className="stack grid gap-4 min-w-0 *:min-w-0">
      <label className="grid gap-2 text-sm">
        Search tasks
        <Input
          type="search"
          aria-label={decodeDisplayText(`Search ${label.toLowerCase()}`)}
          value={search}
          onChange={(event) => {
            setOffset(0);
            setSearch(event.target.value);
          }}
        />
      </label>
      <label>
        {normalizeText(label)}
        <SelectField
          aria-label={decodeDisplayText(label)}
          required={required}
          value={value}
          onValueChange={onChange}
          options={[
            { value: "", label: required ? "Select task" : "Project root" },
            ...(value && !data.some((t) => t.id === value)
              ? [{ value, label: "Selected task (on another page)" }]
              : []),
            ...(data.map((t) => ({
              value: t.id,
              label: t.title,
            })) ?? []),
          ]}
        />
      </label>
      {query?.loading && <p role="status">Loading task choices…</p>}
      {query?.error && (
        <p role="alert">
          Task choices unavailable.{" "}
          <Button
            type="button"
            onClick={() =>
              void dispatch(loadTaskChoices({ projectId, offset, search }))
            }
          >
            Retry choices
          </Button>
        </p>
      )}
      {!query?.loading && !query?.error && data.length === 0 && (
        <p className="text-sm text-slate-600">No matching tasks.</p>
      )}
      {(offset > 0 || (query?.total ?? 0) > 100) && (
        <div className="actions flex gap-2 items-center flex-wrap [@media(max-width:600px)]:gap-1.5">
          <Button
            type="button"
            variant="ghost"
            disabled={!offset}
            onClick={() => setOffset((v) => Math.max(0, v - 100))}
          >
            Previous choices
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={!query || offset + 100 >= (query?.total ?? 0)}
            onClick={() => setOffset((v) => v + 100)}
          >
            More choices
          </Button>
        </div>
      )}
    </div>
  );
}
type Dependency = TaskBundleInput["dependencies"][number];
export function DependencyRelationshipFields({
  value,
  onChange,
}: {
  value: Pick<Dependency, "type" | "lagDays">;
  onChange: (patch: Pick<Dependency, "type" | "lagDays">) => void;
}) {
  return (
    <div className="form-grid grid grid-cols-[1fr_1fr] gap-4.5 [@media(max-width:600px)]:grid-cols-[1fr]">
      <label>
        Dependency type
        <SelectField
          value={value.type}
          onValueChange={(type) => {
            if (
              type === "FS" ||
              type === "SS" ||
              type === "FF" ||
              type === "SF"
            )
              onChange({ ...value, type });
          }}
          options={Object.entries({
            FS: "Finish to start",
            SS: "Start to start",
            FF: "Finish to finish",
            SF: "Start to finish",
          }).map(([value, label]) => ({ value, label }))}
        />
      </label>
      <label>
        Lag (days)
        <Input
          type="number"
          step="1"
          min={-10000}
          max={10000}
          required
          value={value.lagDays}
          onChange={(e) =>
            onChange({ ...value, lagDays: Number(e.target.value) })
          }
        />
      </label>
    </div>
  );
}
export const relationshipLabels = {
  FS: "Finish to start",
  SS: "Start to start",
  FF: "Finish to finish",
  SF: "Start to finish",
};
