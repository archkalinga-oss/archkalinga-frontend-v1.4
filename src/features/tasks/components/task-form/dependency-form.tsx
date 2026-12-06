"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";
import { useState } from "react";
import type { TaskBundleInput } from "../../api/task-bundle-api";
import {
  dependencySchema,
  type DependencyDraft,
} from "../../schemas/dependency.schema";

import {
  DependencyRelationshipFields,
  TaskSelect,
} from "../dependencies/dependency-fields";

export function DependencyForm({
  initial,
  items,
  projectId,
  onCancel,
  onSave,
  onDraftChange,
}: {
  initial: DependencyDraft;
  items: TaskBundleInput["checklists"];
  projectId: string;
  onCancel: () => void;
  onSave: (value: DependencyDraft) => void;
  onDraftChange?: (value: DependencyDraft) => void;
}) {
  const [draft, setLocalDraft] = useState<DependencyDraft>(() =>
    structuredClone(initial),
  );
  function setDraft(next: DependencyDraft) {
    setLocalDraft(next);
    onDraftChange?.(next);
  }
  const [error, setError] = useState("");
  return (
    <form
      className="stack checklist-create-wizard grid gap-4 min-w-0 *:min-w-0 max-w-165 mt-0 mr-auto mb-0 ml-auto [&_header_h2]:text-[24px] [&_header_h2]:mt-2 [&_header_h2]:mr-0 [&_header_h2]:mb-2 [&_header_h2]:ml-0 [&_header_p]:mt-2 [&_header_p]:mr-0 [&_header_p]:mb-2 [&_header_p]:ml-0"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const result = dependencySchema(items).safeParse(draft);
        if (!result.success) {
          setError(result.error.issues[0].message);
          return;
        }
        onSave(draft);
      }}
    >
      <p className="muted text-[var(--muted)]">
        {draft.kind === "checklist"
          ? "Choose which checklist items depend on one another."
          : "Choose an existing task that this new task depends on."}
      </p>
      <div className="stack checklist-wizard-body grid gap-4 min-w-0 *:min-w-0 min-h-60 pt-3 pr-0 pb-3 pl-0">
        {draft.kind === "checklist" ? (
          (["predecessor", "successor"] as const).map((side) => (
            <label key={side}>
              {side === "predecessor"
                ? "Predecessor checklist"
                : "Successor checklist"}
              <SelectField
                required
                value={draft.value[side]}
                onValueChange={(value) =>
                  setDraft({
                    ...draft,
                    value: { ...draft.value, [side]: value },
                  })
                }
                options={[
                  { value: "", label: "Select checklist" },
                  ...items.map((item, index) => ({
                    value: item.localId,
                    label: item.title || `Checklist ${index + 1}`,
                  })),
                ]}
              />
            </label>
          ))
        ) : (
          <TaskSelect
            projectId={projectId}
            label="Predecessor task"
            value={draft.value.predecessorTaskId}
            onChange={(id) =>
              setDraft({
                ...draft,
                value: { ...draft.value, predecessorTaskId: id },
              })
            }
          />
        )}
        <DependencyRelationshipFields
          value={draft.value}
          onChange={(patch) =>
            setDraft(
              draft.kind === "checklist"
                ? { ...draft, value: { ...draft.value, ...patch } }
                : { ...draft, value: { ...draft.value, ...patch } },
            )
          }
        />
        <p className="muted text-[var(--muted)]">
          Positive lag adds a delay; negative lag allows an overlap.
        </p>
      </div>
      {error && <p role="alert">{normalizeText(error)}</p>}
      <div className="form-actions wizard-footer flex justify-end gap-2 mt-5 border-t border-t-[#e4e7ec] pt-4 sticky bottom-0 bg-[#fff] bg-none z-2 pb-3">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initial.index === undefined ? "Add dependency" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
