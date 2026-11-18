"use client";
import {
  defineTaskDocument,
  reviseDocumentDefinition,
} from "@/features/documents/thunks/document-thunks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { DocumentKind, type InputDocumentKind } from "../enums/document-kind";

import type { RootState } from "@/store/store";
export function DocumentDefinitionForm({
  projectId,
  taskId,
  selected,
  checklistItemId,
  kind,
  onSaved,
}: {
  projectId: string;
  taskId: string;
  selected: RootState["documents"]["list"][number] | undefined;
  checklistItemId?: string;
  kind?: InputDocumentKind;
  onSaved: () => void;
}) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.documents);
  return (
    <form
      key={selected?.document.id ?? "new"}
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const name = String(form.get("name"));
        const description = String(form.get("description"));
        try {
          if (selected)
            await dispatch(
              reviseDocumentDefinition({
                projectId,
                id: selected.document.id,
                body: {
                  name,
                  description,
                  expectedRevision: selected.document.revision,
                },
              }),
            ).unwrap();
          else
            await dispatch(
              defineTaskDocument({
                projectId,
                taskId,
                body: {
                  name,
                  description,
                  idempotencyKey: retryKey({
                    projectId,
                    taskId,
                    name,
                    description,
                    checklistItemId,
                    kind: kind ?? form.get("kind"),
                  }),
                  kind: checklistItemId
                    ? "DELIVERABLE"
                    : (kind ??
                      (form.get("kind") === DocumentKind.Reference
                        ? "REFERENCE"
                        : "STARTER")),
                  ...(checklistItemId ? { checklistItemId } : {}),
                },
              }),
            ).unwrap();
          onSaved();
        } catch {
          /* Preserve the definition draft. */
        }
      }}
    >
      {!selected && (
        <p className="text-sm text-slate-600">
          Define the expected document here. You can upload a file after saving
          this requirement.
        </p>
      )}
      <label className="grid gap-2 text-xs">
        Name
        <Input
          name="name"
          required
          maxLength={300}
          defaultValue={selected?.definition.name ?? ""}
        />
      </label>
      {!selected && !checklistItemId && !kind && (
        <label className="grid gap-2 text-xs">
          Kind
          <SelectField
            name="kind"
            aria-label="Document kind"
            options={[
              { value: "STARTER", label: "Starter document" },
              { value: "REFERENCE", label: "Reference document" },
            ]}
          />
        </label>
      )}
      <label className="grid gap-2 text-xs">
        Description
        <Textarea
          name="description"
          maxLength={10000}
          defaultValue={selected?.definition.description ?? ""}
        />
      </label>
      {state.error && (
        <p role="alert" className="text-red-700">
          {userMessage(
            state.error,
            "We couldn’t complete this file action. Please try again.",
          )}
        </p>
      )}
      <Button type="submit" disabled={state.saving}>
        {selected
          ? "Save changes"
          : checklistItemId
            ? "Save output requirement"
            : "Save document requirement"}
      </Button>
    </form>
  );
}
