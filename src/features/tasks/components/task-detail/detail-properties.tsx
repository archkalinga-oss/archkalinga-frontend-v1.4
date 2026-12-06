"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";

import { loadAllClassifications } from "@/features/projects/thunks/project-settings-thunks";
import { displayDate, displayDuration } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useEffect } from "react";
import type { TaskDetailSummary } from "../../interfaces/task-detail-summary";
import type { TaskSummary } from "../../interfaces/task-types";
export function ClassificationProperties({
  task,
  projectId,
  onEdit,
}: {
  task: TaskSummary;
  projectId: string;
  onEdit: () => void;
}) {
  const dispatch = useAppDispatch();
  const catalog = useAppSelector((s) => s.projects);
  useEffect(() => {
    const request = dispatch(loadAllClassifications(projectId));
    return () => request.abort();
  }, [dispatch, projectId, catalog.settingsVersion]);
  const fields = [
    ["Type", task.taskTypeId, "task-types"],
    ["Priority", task.priorityId, "priorities"],
    ["Severity", task.severityId, "severities"],
  ].filter(
    ([, id, kind]) =>
      !!id ||
      (
        catalog.classificationKinds[
          kind as "task-types" | "priorities" | "severities"
        ] ?? []
      ).some((key) => catalog.classificationEntities[key]?.active),
  );
  if (
    !fields.length &&
    !task.labelIds?.length &&
    !(catalog.classificationKinds.labels ?? []).length
  )
    return null;
  return (
    <section className="border-t border-slate-100 pt-4">
      <h2 className="mb-3 text-sm font-semibold">Properties</h2>
      <dl className="grid gap-2">
        {fields.map(([label, id]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <dt className="text-slate-500">{normalizeText(label)}</dt>
            <dd>
              {task.capabilities?.canManage ? (
                <Button
                  variant="unstyled"
                  type="button"
                  className="rounded border-0 bg-transparent px-2 py-1 text-sm hover:bg-emerald-50 focus-visible:outline-2"
                  aria-label={decodeDisplayText(`Edit ${label?.toLowerCase()}`)}
                  onClick={onEdit}
                >
                  {decodeDisplayText(
                    id
                      ? (catalog.classificationEntities[id]?.name ??
                          "Unavailable")
                      : "Not set",
                  )}
                </Button>
              ) : id ? (
                (catalog.classificationEntities[id]?.name ?? "Unavailable")
              ) : (
                "Not set"
              )}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        {task.labelIds?.map((id) => (
          <span
            key={id}
            className="rounded-full bg-slate-100 px-2 py-1 text-xs"
          >
            {normalizeText(
              catalog.classificationEntities[id]?.name ?? "Unavailable label",
            )}
          </span>
        ))}
        {task.capabilities?.canManage &&
          ((catalog.classificationKinds.labels ?? []).length > 0 ||
            !!task.labelIds?.length) && (
            <Button
              variant="ghost"
              aria-label="Edit task labels"
              onClick={onEdit}
            >
              + Labels
            </Button>
          )}
      </div>
    </section>
  );
}
export function ScheduleProperties({
  duration,
  startConstraint,
  schedule,
  taskDuration = false,
  derived = false,
}: {
  duration?: string | null;
  startConstraint?: string | null;
  schedule: TaskDetailSummary | undefined;
  taskDuration?: boolean;
  derived?: boolean;
}) {
  return (
    <div className="grid gap-3">
      <dl className="work-schedule-properties grid gap-3 text-sm">
        {[
          [
            taskDuration ? "Stored task duration" : "Duration",
            displayDuration(duration),
          ],
          [
            "Start constraint",
            startConstraint ? displayDate(startConstraint) : "None",
          ],
          [
            "Planned start",
            schedule === undefined
              ? "Loading…"
              : schedule.schedule === undefined
                ? "Unavailable"
                : schedule.schedule?.status === "READY"
                  ? displayDate(schedule.schedule.earlyStartDate)
                  : "Not scheduled in this run",
          ],
          [
            "Planned finish",
            schedule === undefined
              ? "Loading…"
              : schedule.schedule === undefined
                ? "Unavailable"
                : schedule.schedule?.status === "READY"
                  ? displayDate(schedule.schedule.earlyFinishDate)
                  : "Not scheduled in this run",
          ],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-slate-500">{normalizeText(label)}</dt>
            <dd className="text-right">{decodeDisplayText(value)}</dd>
          </div>
        ))}
      </dl>
      {taskDuration && derived && (
        <p className="text-xs leading-relaxed text-slate-500">
          Planned dates span the scheduled checklist and child-task work. The
          stored task duration is not added to that span.
        </p>
      )}
      {duration == null && (
        <p className="text-xs leading-relaxed text-slate-500">
          An unset duration uses 1 working day when scheduled as an activity. It
          does not mean zero days; zero-day work is not supported.
        </p>
      )}
    </div>
  );
}
