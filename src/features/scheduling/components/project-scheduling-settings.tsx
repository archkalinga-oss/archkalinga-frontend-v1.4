"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";

import { loadProject } from "@/features/projects/thunks/project-thunks";
import { useRetryKey } from "@/shared/lib/use-retry-key";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect, useState } from "react";
import {
  calculateSchedule,
  loadScheduleSettings,
  updateProjectPlanning,
} from "../thunks/schedule-thunks";
import { ProjectCalendar } from "./project-calendar";
import { ScheduleDependencies } from "./schedule-dependencies";
import { ScheduleHistory } from "./schedule-history";
export function ProjectSchedulingSettings({
  projectId,
}: {
  projectId: string;
}) {
  const retryKey = useRetryKey();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.scheduling);
  const project = useAppSelector((s) => s.projects.current);
  const [tab, setTab] = useState("Planning");
  useEffect(() => {
    const pending = dispatch(loadScheduleSettings(projectId));
    void dispatch(loadProject(projectId));
    return () => pending.abort();
  }, [dispatch, projectId, state.version]);
  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap gap-2">
        {["Planning", "Calendar", "Dependencies", "Runs & overrides"].map(
          (label) => (
            <Button
              variant={tab === label ? "primary" : "secondary"}
              key={label}
              onClick={() => setTab(label)}
            >
              {normalizeText(label)}
            </Button>
          ),
        )}
      </div>
      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest schedule. Please try again.",
          )}
        </p>
      )}
      {tab === "Calendar" ? (
        <ProjectCalendar projectId={projectId} />
      ) : tab === "Dependencies" ? (
        <ScheduleDependencies projectId={projectId} />
      ) : tab === "Runs & overrides" ? (
        <ScheduleHistory projectId={projectId} />
      ) : (
        project && (
          <form
            key={`${project.id}:${project.revision}`}
            className="grid max-w-2xl gap-4 rounded-xl border border-slate-200 bg-white p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void dispatch(
                updateProjectPlanning({
                  projectId,
                  body: {
                    plannedStartDate: String(form.get("start")),
                    requiredFinishDate: String(form.get("finish")) || null,
                    reason: String(form.get("reason")),
                    expectedRevision: project.revision,
                    idempotencyKey: retryKey({
                      operation: "planning",
                      projectId,
                      fields: Object.fromEntries(form),
                      revision: project.revision,
                    }),
                  },
                }),
              );
            }}
          >
            <h2 className="m-0 text-base">Project planning</h2>
            <label className="grid gap-2 text-xs">
              Planned start
              <Input
                required
                type="date"
                name="start"
                defaultValue={project.plannedStartDate ?? ""}
              />
            </label>
            <label className="grid gap-2 text-xs">
              Required finish
              <Input
                type="date"
                name="finish"
                defaultValue={project.requiredFinishDate ?? ""}
              />
            </label>
            <label className="grid gap-2 text-xs">
              Reason
              <Input required name="reason" maxLength={2000} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={state.saving}>
                Save planning
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={state.saving}
                onClick={() =>
                  void dispatch(
                    calculateSchedule({
                      projectId,
                      body: {
                        expectedRevision: project.scheduleInputRevision,
                        idempotencyKey: retryKey({
                          operation: "calculate",
                          projectId,
                          revision: project.scheduleInputRevision,
                        }),
                      },
                    }),
                  )
                }
              >
                Recalculate schedule
              </Button>
            </div>
          </form>
        )
      )}
    </section>
  );
}
