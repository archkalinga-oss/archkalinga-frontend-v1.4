"use client";
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadAllClassifications } from "@/features/projects/projectSettingsThunks";
import { displayDate, displayDuration } from "@/shared/lib/display-format";
import { Button } from "@/shared/ui/button";
import { factKey, loadDetailFacts } from "./detailFacts";
import type { Task } from "../taskTypes";
export function useDetailFacts(
  projectId: string,
  taskId: string,
  itemId?: string,
) {
  const dispatch = useAppDispatch();
  const version = useAppSelector((s) => s.detailFacts.version);
  const taskVersion = useAppSelector((s) => s.tasks.version);
  const documentVersion = useAppSelector((s) => s.documents.version);
  const requestVersion = useAppSelector((s) => s.requests.version);
  const commentVersion = useAppSelector((s) => s.collaboration.version);
  const runId = useAppSelector((s) => s.projects.current?.currentScheduleRunId);
  const facts = useAppSelector(
    (s) => s.detailFacts.entries[factKey(taskId, itemId)],
  );
  useEffect(() => {
    const request = dispatch(loadDetailFacts({ projectId, taskId, itemId }));
    return () => request.abort();
  }, [
    dispatch,
    projectId,
    taskId,
    itemId,
    runId,
    version,
    taskVersion,
    documentVersion,
    requestVersion,
    commentVersion,
  ]);
  return facts;
}
export function ClassificationProperties({
  task,
  projectId,
  onEdit,
}: {
  task: Task;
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
            <dt className="text-slate-500">{label}</dt>
            <dd>
              {task.capabilities?.canManage ? (
                <Button
                  variant="unstyled"
                  type="button"
                  className="rounded border-0 bg-transparent px-2 py-1 text-sm hover:bg-emerald-50 focus-visible:outline-2"
                  aria-label={`Edit ${label?.toLowerCase()}`}
                  onClick={onEdit}
                >
                  {id
                    ? (catalog.classificationEntities[id]?.name ??
                      "Unavailable")
                    : "Not set"}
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
            {catalog.classificationEntities[id]?.name ?? "Unavailable label"}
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
}: {
  duration?: string | null;
  startConstraint?: string | null;
  schedule: ReturnType<typeof useDetailFacts>;
}) {
  return (
    <dl className="grid gap-3 text-sm">
      {[
        ["Duration", displayDuration(duration)],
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
              : displayDate(schedule.schedule?.earlyStartDate),
        ],
        [
          "Planned finish",
          schedule === undefined
            ? "Loading…"
            : schedule.schedule === undefined
              ? "Unavailable"
              : displayDate(schedule.schedule?.earlyFinishDate),
        ],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-slate-500">{label}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
