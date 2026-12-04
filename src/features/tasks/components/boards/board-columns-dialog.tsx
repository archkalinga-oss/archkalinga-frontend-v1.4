"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import { createStatus } from "@/features/projects/thunks/project-settings-thunks";
import { loadProject } from "@/features/projects/thunks/project-thunks";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { SelectField } from "@/shared/ui/select-field";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useState } from "react";

export function BoardColumnsDialog({
  projectId,
  open,
  onClose,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const statuses = useAppSelector((s) => s.projects.current?.statuses ?? []);
  const [name, setName] = useState("");
  const [stage, setStage] = useState<"TODO" | "IN_PROGRESS">("IN_PROGRESS");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
      title="Add column"
      description="Give your team another step to organize active work."
    >
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          setError(undefined);
          try {
            await dispatch(
              createStatus({
                projectId,
                body: {
                  name: name.trim(),
                  stage,
                  rank: Math.max(-1, ...statuses.map((s) => s.rank)) + 1,
                },
              }),
            ).unwrap();
            await dispatch(loadProject(projectId)).unwrap();
            setName("");
            onClose();
          } catch (error) {
            setError(
              userMessage(
                error instanceof Error ? error.message : error,
                "Could not add this column. Try again.",
              ),
            );
          } finally {
            setSaving(false);
          }
        }}
      >
        <label className="grid gap-2 text-sm font-medium">
          Column name
          <Input
            autoFocus
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ready for production"
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Workflow stage
          <SelectField
            aria-label="Column workflow stage"
            value={stage}
            onValueChange={(value) => setStage(value as typeof stage)}
            options={[
              { value: "TODO", label: "To do" },
              { value: "IN_PROGRESS", label: "In progress" },
            ]}
          />
        </label>
        <p className="text-xs leading-relaxed text-slate-600">
          Cards keep the permissions of this stage. In review and Done stay
          connected to your submission and review process.
        </p>
        {error && (
          <p role="alert" className="text-sm text-rose-800">
            {normalizeText(error)}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !name.trim()}>
            {saving ? "Adding…" : "Add column"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
