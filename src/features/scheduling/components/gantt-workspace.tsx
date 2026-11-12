"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";

import { Gantt, Willow, locateTask } from "@svar-ui/react-gantt";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ScheduleInspector } from "./schedule-inspector";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadSchedule } from "../thunks/schedule-thunks";
import { toGanttLinks, toGanttTasks } from "../utils/gantt-adapter";
export default function GanttWorkspace({ projectId }: { projectId: string }) {
  const [scale, setScale] = useState("week");
  const params = useSearchParams();
  const runId = params.get("runId") ?? undefined;
  const [selected, setSelected] = useState<{
    kind: "task" | "checklist";
    id: string;
    taskId?: string;
  }>();
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.scheduling);
  const version = useAppSelector((s) => s.tasks.version);
  const entities = useAppSelector((s) => s.tasks.entities);

  useEffect(() => {
    const request = dispatch(loadSchedule({ projectId, runId }));
    return () => request.abort();
  }, [dispatch, projectId, version, runId]);
  const items = state.projection?.items ?? [];
  return (
    <>
      {state.error && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t load the latest schedule. Please try again.",
          )}
        </p>
      )}
      <div className="toolbar flex justify-between items-center [gap:16px] [margin-bottom:20px] flex-wrap [&_input]:[width:250px] [@media(max-width:760px)]:[&_input]:w-full">
        <p className="muted [color:var(--muted)]">
          Project timeline · double-click a task to explore its schedule
        </p>
        <label className="timeline-scale">
          View
          <SelectField
            aria-label="Timeline scale"
            value={scale}
            onValueChange={(next) => setScale(next)}
            options={[
              { value: "day", label: "Days" },
              { value: "week", label: "Weeks" },
              { value: "month", label: "Months" },
            ]}
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          disabled={state.loading}
          onClick={() => void dispatch(loadSchedule({ projectId, runId }))}
        >
          Refresh schedule
        </Button>
      </div>
      {state.loading && <p role="status">Loading schedule…</p>}
      {!items.length && state.error ? null : !items.length && !state.loading ? (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>Your timeline is taking shape</h2>
          <p>Scheduled tasks will appear here when a timeline is available.</p>
        </div>
      ) : (
        <div
          className="gantt [height:550px] [border:1px_solid_var(--border)] [border-radius:10px] overflow-hidden bg-white [&_>_div]:h-full"
          aria-label="Read-only project schedule"
          onDoubleClick={(event) => {
            const located = locateTask(event.nativeEvent);
            const item = items.find((i) => i.id === located?.id);
            const taskId = item?.kind === "task" ? item.id : item?.parentTaskId;
            if (item && taskId)
              setSelected({ kind: item.kind, id: item.id, taskId });
          }}
        >
          <Willow fonts={false}>
            <Gantt
              readonly
              tasks={toGanttTasks(items, entities)}
              links={toGanttLinks(items, state.projection?.dependencies ?? [])}
              scales={[
                { unit: "month", step: 1, format: "%F %Y" },
                {
                  unit:
                    scale === "month"
                      ? "month"
                      : scale === "week"
                        ? "week"
                        : "day",
                  step: 1,
                  format: (date: Date) =>
                    date.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                    }),
                },
              ]}
              columns={[
                { id: "text", header: "Task name", width: 280 },
                { id: "start", header: "Start", width: 100 },
                { id: "end", header: "Finish", width: 100 },
              ]}
            />
          </Willow>
        </div>
      )}
      {state.projection?.hasMore && "nextOffset" in state.projection && (
        <Button
          type="button"
          variant="secondary"
          disabled={state.loading}
          onClick={() =>
            void dispatch(
              loadSchedule({
                projectId,
                offset: state.projection?.nextOffset ?? 0,
                runId: state.projection?.runId,
              }),
            )
          }
        >
          Load more scheduled work
        </Button>
      )}
      {selected && (
        <ScheduleInspector
          projectId={projectId}
          target={selected}
          runId={state.projection?.runId}
          onClose={() => setSelected(undefined)}
        />
      )}
    </>
  );
}
