"use client";
import { updateWorkspaceSettings } from "@/features/projects/thunks/project-settings-thunks";
import { successMessage, userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { ScopeDetail } from "../api/access-api";
export function WorkspaceGeneralSettings({ detail }: { detail: ScopeDetail }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.projects);
  if (!("discoveryEnabled" in detail)) return null;
  return (
    <form
      key={`${detail.id}:${detail.revision}`}
      className="grid max-w-2xl gap-4 rounded-xl border border-slate-200 bg-white p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void dispatch(
          updateWorkspaceSettings({
            workspaceId: detail.id,
            body: {
              name: String(form.get("name")),
              discoveryEnabled: form.get("discovery") === "on",
              archived: form.get("archived") === "on",
              expectedRevision: detail.revision,
            },
          }),
        );
      }}
    >
      <h2 className="m-0 text-base">Workspace settings</h2>
      <label className="grid gap-2 text-xs">
        Workspace name
        <Input
          name="name"
          required
          maxLength={160}
          defaultValue={detail.name}
        />
      </label>
      <label className="flex items-center gap-2 text-xs">
        <Checkbox
          value="on"
          name="discovery"
          defaultChecked={detail.discoveryEnabled}
        />
        Enable people discovery in this workspace
      </label>
      <label className="flex items-center gap-2 text-xs">
        <Checkbox
          value="on"
          name="archived"
          defaultChecked={!!detail.archivedAt}
        />
        Archived
      </label>
      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {userMessage(
            state.error,
            "We couldn’t update this information just now. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p role="status" className="text-xs text-emerald-700">
          {successMessage(state.notice)}
        </p>
      )}
      <Button type="submit" disabled={state.saving}>
        Save workspace
      </Button>
    </form>
  );
}
