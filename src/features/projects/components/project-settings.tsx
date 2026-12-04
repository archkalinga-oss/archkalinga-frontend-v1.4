"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";
import { SectionTabs } from "@/shared/components/section-tabs";
import { successMessage, userMessage } from "@/shared/lib/user-message";
import { Checkbox } from "@/shared/ui/checkbox";

import { ProjectSchedulingSettings } from "@/features/scheduling/components/project-scheduling-settings";
import { PageHeading } from "@/shared/components/page-heading";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import { updateProjectSettings } from "../thunks/project-settings-thunks";
import { loadProject } from "../thunks/project-thunks";
import { ProjectClassifications } from "./project-classifications";
import { ProjectStatuses } from "./project-statuses";
export function ProjectSettings({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.projects);
  const [tab, setTab] = useState("General");
  useEffect(() => {
    const pending = dispatch(loadProject(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, state.settingsVersion]);
  return (
    <>
      <PageHeading
        title="Project settings"
        description={decodeDisplayText(state.current?.name)}
      />
      <SectionTabs
        items={["General", "Status columns", "Classifications", "Scheduling"]}
        value={tab}
        onChange={setTab}
      />
      {state.error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest project information. Please try again.",
          )}
        </p>
      )}
      {state.notice && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          {successMessage(state.notice)}
        </p>
      )}
      {tab === "Classifications" ? (
        <ProjectClassifications projectId={projectId} />
      ) : tab === "Status columns" ? (
        <ProjectStatuses projectId={projectId} />
      ) : tab === "Scheduling" ? (
        <ProjectSchedulingSettings projectId={projectId} />
      ) : (
        state.current && (
          <form
            key={`${state.current.id}:${state.current.revision}`}
            className="grid max-w-2xl gap-4 rounded-xl border border-slate-200 bg-white p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void dispatch(
                updateProjectSettings({
                  projectId,
                  body: {
                    name: String(form.get("name")),
                    description: String(form.get("description")),
                    archived: form.get("archived") === "on",
                    expectedRevision: state.current!.revision,
                  },
                }),
              );
            }}
          >
            <label className="grid gap-2 text-xs">
              Project name
              <Input
                required
                name="name"
                maxLength={160}
                defaultValue={state.current.name}
              />
            </label>
            <label className="grid gap-2 text-xs">
              Description
              <Textarea
                name="description"
                maxLength={10000}
                defaultValue={state.current.description}
              />
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                value="on"
                name="archived"
                defaultChecked={!!state.current.archivedAt}
              />
              Archived
            </label>
            <Button type="submit" disabled={state.saving}>
              Save project
            </Button>
          </form>
        )
      )}
    </>
  );
}
