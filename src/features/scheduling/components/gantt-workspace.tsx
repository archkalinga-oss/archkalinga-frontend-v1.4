"use client";
import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { SelectField } from "@/shared/ui/select-field";

import {
  Gantt,
  Willow,
  locateTask,
  type IApi,
  type ITask,
} from "@svar-ui/react-gantt";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChartNoAxesGantt,
  RefreshCw,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { ScheduleInspector } from "./schedule-inspector";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadSchedule } from "../thunks/schedule-thunks";
import {
  parseLocalDate,
  toGanttLinks,
  toGanttTasks,
  toScheduleRows,
} from "../utils/gantt-adapter";
function ScheduleBar({ data }: { data: ITask }) {
  const status = data.scheduleCritical
    ? "Critical path"
    : `${data.totalFloatDays} days float`;
  return (
    <div
      className="gantt-bar-label"
      data-critical={data.scheduleCritical ? "true" : "false"}
      title={`${data.text} · ${status}`}
    >
      <span aria-hidden="true">{data.scheduleCritical ? "◆ " : ""}</span>
      {data.text}
      <span className="sr-only"> · {status}</span>
    </div>
  );
}

export default function GanttWorkspace({ projectId }: { projectId: string }) {
  const api = useRef<IApi | null>(null);
  const pan = useRef<{ x: number; left: number; pointerId: number } | null>(
    null,
  );
  const [today] = useState(() => new Date());
  const [query, setQuery] = useState("");
  const [scale, setScale] = useState("fit");
  const [navigationDate, setNavigationDate] = useState<Date>();
  useEffect(() => {
    if (navigationDate)
      api.current?.exec("scroll-chart", { date: navigationDate });
  }, [navigationDate, scale]);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [focusedId, setFocusedId] = useState<string>();
  const chartPanel = useRef<HTMLDivElement>(null);
  const treePanel = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(500);

  const [highlightCritical, setHighlightCritical] = useState(true);
  const [showDates, setShowDates] = useState(false);
  const [detailId, setDetailId] = useState("");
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
  const items = useMemo(
    () => state.projection?.items ?? [],
    [state.projection?.items],
  );
  const rows = useMemo(
    () => toScheduleRows(items, entities, collapsed, query),
    [items, entities, collapsed, query],
  );
  const visibleItems = useMemo(() => rows.map((row) => row.item), [rows]);
  useEffect(() => {
    const element = chartPanel.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setChartWidth(entry.contentRect.width),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [items.length]);
  const tasks = useMemo(
    () => toGanttTasks(visibleItems, entities),
    [visibleItems, entities],
  );
  const links = useMemo(
    () => toGanttLinks(visibleItems, state.projection?.dependencies ?? []),
    [visibleItems, state.projection?.dependencies],
  );
  const criticalCount = items.filter((item) => item.critical).length;
  const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const start = items.length
    ? items.reduce(
        (a, b) => (a < b.earlyStart ? a : b.earlyStart),
        items[0].earlyStart,
      )
    : undefined;
  const finish = items.length
    ? items.reduce(
        (a, b) => (a > b.earlyFinish ? a : b.earlyFinish),
        items[0].earlyFinish,
      )
    : undefined;
  const bounds = useMemo(() => {
    const first = start ? parseLocalDate(start) : new Date();
    const last = finish ? parseLocalDate(finish) : first;
    const from = new Date(
      first.getFullYear(),
      first.getMonth(),
      first.getDate() - 1,
    );
    const to = new Date(
      last.getFullYear(),
      last.getMonth(),
      last.getDate() + 2,
    );
    return {
      start: from,
      end: to,
      days: Math.round(
        (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
          Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
          86400000,
      ),
    };
  }, [start, finish]);
  const fitCellWidth = Math.max(1, (chartWidth - 2) / bounds.days);
  function focusTask(id: string) {
    setFocusedId(id);
    setDetailId(id);
    const item = items.find((entry) => entry.id === id);
    if (item) setNavigationDate(parseLocalDate(item.earlyStart));
  }
  function inspect(id: string) {
    const item = items.find((entry) => entry.id === id);
    const taskId = item?.kind === "task" ? item.id : item?.parentTaskId;
    if (item && taskId) setSelected({ kind: item.kind, id: item.id, taskId });
  }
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
      <section className="gantt-toolbar" aria-label="Timeline controls">
        <div className="gantt-heading">
          <span className="gantt-heading-icon">
            <ChartNoAxesGantt size={20} aria-hidden="true" />
          </span>
          <div>
            <h2>Project timeline</h2>
            {state.projection?.calendar && (
              <p className="text-xs text-slate-600">
                Working-day dates · {state.projection.calendar.timezone}
                {runId ? " · Historical timing with current work titles" : ""}
              </p>
            )}
            <p>
              {items.length} scheduled {items.length === 1 ? "item" : "items"} ·{" "}
              {links.length}{" "}
              {links.length === 1 ? "dependency" : "dependencies"}
            </p>
          </div>
        </div>
        <div className="gantt-controls">
          <label className="timeline-scale">
            View
            <SelectField
              aria-label="Timeline scale"
              value={scale}
              onValueChange={setScale}
              options={[
                { value: "fit", label: "Fit schedule" },
                { value: "day", label: "Days" },
                { value: "week", label: "Weeks" },
                { value: "month", label: "Months" },
              ]}
            />
          </label>
          <Button
            type="button"
            variant="secondary"
            aria-pressed={highlightCritical}
            onClick={() => setHighlightCritical(!highlightCritical)}
          >
            <span className="gantt-critical-symbol" aria-hidden="true">
              ◆
            </span>{" "}
            Critical path
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-pressed={showDates}
            onClick={() => setShowDates(!showDates)}
          >
            <CalendarDays size={15} aria-hidden="true" />{" "}
            {showDates ? "Hide dates" : "Show dates"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={state.loading}
            onClick={() => void dispatch(loadSchedule({ projectId, runId }))}
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={state.loading ? "animate-spin" : undefined}
            />
            {state.loading ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
      </section>
      <div className="gantt-search-row">
        <input
          type="search"
          aria-label="Search scheduled work"
          placeholder="Search tasks and checklists…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <span role="status">
            {visibleItems.length} of {items.length} items
          </span>
        )}
        <Button
          type="button"
          variant="secondary"
          disabled={!start}
          onClick={() =>
            start &&
            api.current?.exec("scroll-chart", { date: parseLocalDate(start) })
          }
        >
          Jump to start
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setScale("day");
            setNavigationDate(new Date());
          }}
        >
          Today
        </Button>
      </div>
      <div className="gantt-tree-controls">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setCollapsed(new Set())}
        >
          Expand all
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setCollapsed(new Set(items.map((item) => item.id)))}
        >
          Collapse all
        </Button>
        <span>Click a task name to find its bar</span>
      </div>
      {start && finish && (
        <div className="gantt-context">
          <span>
            {dateFormat.format(parseLocalDate(start))} –{" "}
            {dateFormat.format(parseLocalDate(finish))}
          </span>
          <span>
            Drag the calendar to pan · Double-click a task for details
          </span>
        </div>
      )}
      {!!items.length && (
        <aside className="gantt-guide" aria-label="Critical path guide">
          <div className="gantt-legend">
            <span>
              <span className="gantt-critical-symbol" aria-hidden="true">
                ◆
              </span>{" "}
              {criticalCount} critical {criticalCount === 1 ? "item" : "items"}
              {state.projection?.hasMore ? " loaded" : ""}
            </span>
            <span>
              <span className="gantt-standard-symbol" aria-hidden="true">
                ▬
              </span>{" "}
              Non-critical work
            </span>
            <span>↳ Dependency</span>
          </div>
          <p>
            <strong>Pro tip:</strong> Focus on critical work first: delays can
            push the project finish. Open schedule details to see float,
            constraints, and driving inputs.
          </p>
          {state.projection?.hasMore && (
            <p>
              Showing part of the schedule. Load more work to see additional
              critical items and dependencies.
            </p>
          )}
        </aside>
      )}
      {state.loading && <p role="status">Loading schedule…</p>}
      {!items.length && state.error ? null : !items.length && !state.loading ? (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>Your timeline is taking shape</h2>
          <p>Scheduled tasks will appear here when a timeline is available.</p>
        </div>
      ) : (
        <div
          className="gantt-split"
          data-highlight-critical={highlightCritical}
        >
          <div className="gantt-task-panel">
            <div className="gantt-task-header">Scheduled work</div>
            <div
              className="gantt-task-rows"
              ref={treePanel}
              onScroll={(event) => {
                api.current?.exec("scroll-chart", {
                  top: event.currentTarget.scrollTop,
                });
              }}
            >
              {rows.map(({ item, title, depth, expandable }) => (
                <div
                  key={item.id}
                  className="gantt-task-row"
                  data-selected={focusedId === item.id}
                  style={{ paddingLeft: 8 + Math.min(depth, 6) * 14 }}
                >
                  {expandable ? (
                    <button
                      type="button"
                      className="gantt-toggle"
                      aria-label={`${collapsed.has(item.id) && !query.trim() ? "Expand" : "Collapse"} ${title}`}
                      aria-expanded={!collapsed.has(item.id) || !!query.trim()}
                      onClick={() => {
                        setQuery("");
                        setCollapsed((current) => {
                          const next = new Set(current);
                          if (next.has(item.id)) next.delete(item.id);
                          else next.add(item.id);
                          return next;
                        });
                      }}
                    >
                      {collapsed.has(item.id) && !query.trim() ? (
                        <ChevronRight size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                    </button>
                  ) : (
                    <span className="gantt-toggle-spacer" />
                  )}
                  <button
                    type="button"
                    className="gantt-task-name"
                    title={title}
                    onClick={() => focusTask(item.id)}
                  >
                    {item.critical && (
                      <span
                        className="gantt-critical-symbol"
                        aria-label="Critical path"
                      >
                        ◆{" "}
                      </span>
                    )}
                    {title}
                    {showDates && (
                      <span className="gantt-row-dates">
                        {dateFormat.format(parseLocalDate(item.earlyStart))} –{" "}
                        {dateFormat.format(parseLocalDate(item.earlyFinish))}
                      </span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div
            ref={chartPanel}
            data-highlight-critical={highlightCritical}
            className="gantt [height:550px] [border:1px_solid_var(--border)] [border-radius:10px] overflow-hidden bg-white [&_>_div]:h-full"
            aria-label="Read-only project schedule"
            aria-busy={state.loading}
            onPointerDown={(event) => {
              if (
                event.button !== 0 ||
                !(event.target instanceof Element) ||
                event.target.closest(
                  '[role="grid"], [data-task-id], button, input, [role="separator"]',
                )
              )
                return;
              pan.current = {
                x: event.clientX,
                left: api.current?.getState().scrollLeft ?? 0,
                pointerId: event.pointerId,
              };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (pan.current)
                api.current?.exec("scroll-chart", {
                  left: Math.max(
                    0,
                    pan.current.left + pan.current.x - event.clientX,
                  ),
                });
            }}
            onPointerUp={(event) => {
              if (
                pan.current &&
                event.currentTarget.hasPointerCapture(event.pointerId)
              )
                event.currentTarget.releasePointerCapture(event.pointerId);
              pan.current = null;
            }}
            onPointerCancel={() => {
              pan.current = null;
            }}
            onClick={(event) => {
              const located = locateTask(event.nativeEvent);
              if (located) {
                setFocusedId(String(located.id));
                setDetailId(String(located.id));
              }
            }}
            onDoubleClick={(event) => {
              const located = locateTask(event.nativeEvent);
              if (located) inspect(String(located.id));
            }}
          >
            <Willow fonts={false}>
              <Gantt
                readonly
                ref={api}
                activeTask={focusedId}
                taskTemplate={ScheduleBar}
                start={
                  scale === "fit"
                    ? bounds.start
                    : new Date(
                        Math.min(bounds.start.getTime(), today.getTime()),
                      )
                }
                end={
                  scale === "fit"
                    ? bounds.end
                    : new Date(
                        Math.max(bounds.end.getTime(), today.getTime()) +
                          14 * 86400000,
                      )
                }
                columns={false}
                displayMode="chart"
                onscrollchart={({ top }) => {
                  if (
                    typeof top === "number" &&
                    treePanel.current &&
                    Math.abs(treePanel.current.scrollTop - top) > 1
                  )
                    treePanel.current.scrollTop = top;
                }}
                tasks={tasks}
                links={links}
                cellWidth={
                  scale === "fit"
                    ? fitCellWidth
                    : scale === "day"
                      ? 44
                      : scale === "week"
                        ? 140
                        : 160
                }
                cellHeight={44}
                scales={[
                  {
                    unit: scale === "month" ? "year" : "month",
                    step: 1,
                    format: scale === "month" ? "%Y" : "%F %Y",
                  },
                  {
                    unit:
                      scale === "month"
                        ? "month"
                        : scale === "week"
                          ? "week"
                          : "day",
                    step: 1,
                    format: (date: Date) =>
                      scale === "fit" && fitCellWidth < 28
                        ? ""
                        : date.toLocaleDateString("en-GB", {
                            day: scale === "month" ? undefined : "numeric",
                            month: "short",
                          }),
                  },
                ]}
              />
            </Willow>
          </div>
        </div>
      )}
      {!!items.length && !visibleItems.length && (
        <p role="status">
          No scheduled work matches “{query}”. Clear the search to see the full
          schedule.
        </p>
      )}
      {!!items.length && (
        <div className="gantt-details-control">
          <SelectField
            aria-label="Task to inspect"
            value={items.some((item) => item.id === detailId) ? detailId : ""}
            onValueChange={setDetailId}
            options={[
              { value: "", label: "Choose scheduled work…" },
              ...tasks.map((task) => ({
                value: String(task.id),
                label: `${task.scheduleCritical ? "◆ Critical · " : ""}${task.text}`,
              })),
            ]}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={!items.some((item) => item.id === detailId)}
            onClick={() => inspect(detailId)}
          >
            View schedule details
          </Button>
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
