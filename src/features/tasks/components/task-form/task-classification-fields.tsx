"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { loadAllClassifications } from "@/features/projects/thunks/project-settings-thunks";
import { Checkbox } from "@/shared/ui/checkbox";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";
import type { TaskBundleInput } from "../../api/task-bundle-api";
export function TaskClassificationFields({
  projectId,
  value,
  onChange,
}: {
  projectId: string;
  value: TaskBundleInput["task"];
  onChange: (value: TaskBundleInput["task"]) => void;
}) {
  const dispatch = useAppDispatch();
  const catalog = useAppSelector((s) => s.projects);
  useEffect(() => {
    const request = dispatch(loadAllClassifications(projectId));
    return () => request.abort();
  }, [dispatch, projectId, catalog.settingsVersion]);
  const fields = [
    ["taskTypeId", "Task type", "task-types"],
    ["priorityId", "Priority", "priorities"],
    ["severityId", "Severity", "severities"],
  ] as const;
  return (
    <details>
      <summary>Classifications (optional)</summary>
      <div className="grid gap-3 pt-3">
        {fields.map(([key, label, kind]) => (
          <label key={key}>
            {normalizeText(label)}
            <SelectField
              aria-label={decodeDisplayText(label)}
              value={value[key] ?? ""}
              onValueChange={(id) => onChange({ ...value, [key]: id || null })}
              options={[
                { value: "", label: "None" },
                ...(value[key] && !catalog.classificationEntities[value[key]]
                  ? [
                      {
                        value: value[key],
                        label: "Current selection (unavailable)",
                      },
                    ]
                  : []),
                ...(catalog.classificationKinds[kind] ?? [])
                  .map((id) => catalog.classificationEntities[id])
                  .filter((row) => row && (row.active || row.id === value[key]))
                  .map((row) => ({ value: row.id, label: row.name })),
              ]}
            />
          </label>
        ))}
        <p>Labels</p>
        {(catalog.classificationKinds.labels ?? [])
          .map((id) => catalog.classificationEntities[id])
          .filter(
            (row) => row && (row.active || value.labelIds?.includes(row.id)),
          )
          .map((row) => (
            <label key={row.id} className="flex items-center gap-2">
              <Checkbox
                checked={value.labelIds?.includes(row.id) ?? false}
                onCheckedChange={(checked) =>
                  onChange({
                    ...value,
                    labelIds: checked
                      ? [...(value.labelIds ?? []), row.id]
                      : (value.labelIds ?? []).filter((id) => id !== row.id),
                  })
                }
              />
              {decodeDisplayText(row.name)}
            </label>
          ))}
      </div>
    </details>
  );
}
