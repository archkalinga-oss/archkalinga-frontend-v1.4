"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import { classificationKinds as kinds } from "../enums/classification-kind";
import {
  createClassification,
  deleteClassification,
  loadClassifications,
  updateClassification,
  type ClassificationKind,
} from "../thunks/project-settings-thunks";
export function ProjectClassifications({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.projects);
  const [kind, setKind] = useState<ClassificationKind>("labels");
  const [name, setName] = useState("");
  const [color, setColor] = useState("#476fae");
  const [editing, setEditing] = useState<string>();
  const [replacement, setReplacement] = useState("");
  useEffect(() => {
    const pending = dispatch(loadClassifications({ projectId, kind }));
    return () => pending.abort();
  }, [dispatch, projectId, kind, state.settingsVersion]);
  const classifications = state.classificationIds
    .map((id) => state.classificationEntities[id])
    .filter(Boolean);
  const selected = classifications.find((row) => row.id === editing);
  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        {kinds.map((value) => (
          <Button
            key={value}
            variant={kind === value ? "primary" : "secondary"}
            onClick={() => {
              setKind(value);
              setEditing(undefined);
              setName("");
            }}
          >
            {decodeDisplayText(value.replaceAll("-", " "))}
          </Button>
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="divide-y rounded-xl border border-slate-200 bg-white">
          {classifications.map((row) => (
            <article
              key={row.id}
              className="flex items-center justify-between gap-2 p-4"
            >
              <div>
                <strong className="text-sm">
                  {decodeDisplayText(row.name)}
                </strong>
                <p className="text-xs text-slate-400">
                  {row.active ? "Active" : "Inactive"} · rank {row.rank}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing(row.id);
                    setName(row.name);
                    setColor(row.color ?? "#476fae");
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  disabled={state.saving}
                  onClick={() =>
                    void dispatch(
                      deleteClassification({
                        projectId,
                        kind,
                        id: row.id,
                        body: {
                          expectedRevision: row.revision,
                          ...(replacement
                            ? { replacementId: replacement }
                            : {}),
                        },
                      }),
                    )
                  }
                >
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
        <form
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (selected)
                await dispatch(
                  updateClassification({
                    projectId,
                    kind,
                    id: selected.id,
                    body: { name, color, expectedRevision: selected.revision },
                  }),
                ).unwrap();
              else
                await dispatch(
                  createClassification({
                    projectId,
                    kind,
                    body: { name, color },
                  }),
                ).unwrap();
              setEditing(undefined);
              setName("");
            } catch {
              /* Keep the definition. */
            }
          }}
        >
          <h2 className="m-0 text-base">
            {selected ? "Edit classification" : "Add classification"}
          </h2>
          <label className="grid gap-2 text-xs">
            Name
            <Input
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="grid gap-2 text-xs">
            Color
            <Input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={state.saving}>
              Save definition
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
          <label className="grid gap-2 text-xs">
            Replace references when deleting
            <SelectField
              value={replacement}
              onValueChange={(next) => setReplacement(next)}
              aria-label="Replacement classification"
              options={[
                { value: "", label: "No replacement" },
                ...classifications
                  .filter((row) => row.id !== editing)
                  .map((row) => ({ value: row.id, label: row.name })),
              ]}
            />
          </label>
        </form>
      </div>
    </section>
  );
}
