"use client";
import { RichContentField } from "@/shared/components/rich-content";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { Textarea } from "@/shared/ui/textarea";
import { useAppSelector } from "@/store/hooks";
import { impactTypes, requestPriorities } from "../enums/change-request";

import type { CreateChangeRequest as Create } from "../interfaces/change-request";
import type { ChangeRequestFormController } from "../interfaces/change-request-form";
export function ChangeRequestForm({
  draft: requestForm,
}: {
  draft: ChangeRequestFormController;
}) {
  const saving = useAppSelector((state) => state.requests.saving);
  const {
    values: requestFormValues,
    updateFields,
    checklistChoices,
    documents,
    submitRequest,
  } = requestForm;
  const {
    title,
    reason,
    proposal,
    impact,
    priority,
    checklistId,
    documentIds,
    cost,
    days,
  } = requestFormValues;
  return (
    <form
      className="stack grid [gap:18px] panel bg-white [border:1px_solid_var(--border)] [border-radius:12px] [padding:28px] [margin:22px_0] [@media(max-width:760px)]:[padding:20px]"
      onSubmit={(event) => {
        event.preventDefault();
        void submitRequest();
      }}
    >
      <label>
        Title
        <Input
          required
          maxLength={300}
          value={title}
          onChange={(e) => updateFields({ title: e.target.value })}
        />
      </label>
      <label>
        Reason
        <Textarea
          required
          maxLength={10000}
          value={reason}
          onChange={(e) => updateFields({ reason: e.target.value })}
        />
      </label>
      <RichContentField
        label="Proposed changes"
        value={proposal}
        onChange={(proposal) => updateFields({ proposal })}
      />
      <div className="fields grid [grid-template-columns:1fr_1fr] [gap:20px] [&_small]:block [&_small]:[color:var(--muted)] [&_small]:[margin-bottom:8px] [@media(max-width:760px)]:[grid-template-columns:1fr]">
        <label>
          Impact type
          <SelectField
            value={impact}
            onValueChange={(next) =>
              updateFields({ impact: next as Create["impactType"] })
            }
            aria-label="Impact type"
            options={impactTypes.map((i) => ({ value: i, label: i }))}
          />
        </label>
        <label>
          Priority
          <SelectField
            value={priority}
            onValueChange={(next) =>
              updateFields({
                priority: next as NonNullable<Create["priority"]>,
              })
            }
            aria-label="Priority"
            options={requestPriorities.map((i) => ({
              value: i,
              label: i,
            }))}
          />
        </label>
        <label>
          Cost impact
          <Input
            type="number"
            step="any"
            value={cost}
            onChange={(e) => updateFields({ cost: e.target.value })}
          />
        </label>
        <label>
          Time impact (days)
          <Input
            type="number"
            step="any"
            value={days}
            onChange={(e) => updateFields({ days: e.target.value })}
          />
        </label>
      </div>
      <label className="grid gap-2 text-xs">
        Originating checklist (optional)
        <SelectField
          value={checklistId}
          onValueChange={(next) => updateFields({ checklistId: next })}
          aria-label="Originating checklist"
          options={[
            { value: "", label: "No originating checklist" },
            ...checklistChoices,
          ]}
        />
      </label>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-xs text-slate-500">
          Affected documents
        </legend>
        {documents.map((row) => (
          <label
            className="flex items-center gap-2 text-xs"
            key={row.document.id}
          >
            <Checkbox
              checked={documentIds.includes(row.document.id)}
              onCheckedChange={(checked) =>
                updateFields({
                  documentIds: checked
                    ? [...documentIds, row.document.id]
                    : documentIds.filter((id) => id !== row.document.id),
                })
              }
            />
            {row.definition.name}
          </label>
        ))}
      </fieldset>
      <Button
        type="submit"
        className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
        disabled={saving}
      >
        Create request
      </Button>
    </form>
  );
}
