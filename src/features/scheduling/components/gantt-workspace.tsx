"use client";
import { decodeDisplayText } from "@/shared/lib/normalize-text";

import { userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
} from "@/shared/ui/popover";
import styles from "./gantt-workspace.module.css";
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
  SlidersHorizontal,
  Settings2,
  RefreshCw,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { ScheduleInspector } from "./schedule-inspector";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { loadSchedule } from "../thunks/schedule-thunks";
import {
  parseLocalDate,
  collapsedScheduleIds,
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
      title={decodeDisplayText(`${data.text} · ${status}`)}
    >
      <span aria-hidden="true">{data.scheduleCritical ? "◆ " : ""}</span>
      {decodeDisplayText(data.text)}
      <span className="sr-only"> · {decodeDisplayText(status)}</span>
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
  const [collapsedByDefault, setCollapsedByDefault] = useState(false);
  const [collapseExceptions, setCollapseExceptions] = useState<Set<string>>(
    new Set(),
  );
  const [focusedId, setFocusedId] = useState<string>();
  const chartPanel = useRef<HTMLDivElement>(null);
  const treePanel = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(500);

  const [highlightCritical, setHighlightCritical] = useState(true);
  const [showDates, setShowDates] = useState(false);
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
  }, [dispatch, projectId, version, runId, state.version]);
  const items = useMemo(
    () => state.projection?.items ?? [],
    [state.projection?.items],
  );
  const collapsed = useMemo(
    () => collapsedScheduleIds(items, collapsedByDefault, collapseExceptions),
    [items, collapsedByDefault, collapseExceptions],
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
    const item = items.find((entry) => entry.id === id);
    if (item) setNavigationDate(parseLocalDate(item.earlyStart));
  }
  function inspect(id: string) {
    const item = items.find((entry) => entry.id === id);
    const taskId = item?.kind === "task" ? item.id : item?.parentTaskId;
    if (item && taskId) setSelected({ kind: item.kind, id: item.id, taskId });
  }
  return (
    <div className={styles.workspace}>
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
      <section className={styles.toolbar} aria-label="Timeline controls">
        <div className={styles.heading}>
          <h2>Project timeline</h2>
          <p>
            {start && finish
              ? `${dateFormat.format(parseLocalDate(start))} – ${dateFormat.format(parseLocalDate(finish))}`
              : "Scheduled work"}
            {runId ? " · Historical schedule" : ""}
          </p>
        </div>
        <div className={styles.controls}>
          <Button
            variant="ghost"
            onClick={() => {
              setScale("day");
              setNavigationDate(new Date());
            }}
          >
            Today
          </Button>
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
          <Button
            variant="secondary"
            onClick={() => {
              setCollapsedByDefault(false);
              setCollapseExceptions(new Set());
            }}
          >
            Expand all
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setCollapsedByDefault(true);
              setCollapseExceptions(new Set());
            }}
          >
            Collapse all
          </Button>
          <Popover>
            <PopoverTrigger
              aria-label={decodeDisplayText(
                query.trim() ? "Filters · 1" : "Filters",
              )}
              render={<Button variant="secondary" />}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className={styles.filtersLabel}>
                Filters{query.trim() ? " · 1" : ""}
              </span>
            </PopoverTrigger>
            <PopoverContent align="end" className={styles.panel}>
              <PopoverTitle className={styles.panelTitle}>
                Filter timeline
              </PopoverTitle>
              <label className={styles.field}>
                Search loaded scheduled work
                <input
                  type="search"
                  placeholder="Search tasks and checklists…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <p role="status">
                {visibleItems.length} of {items.length} scheduled items shown
              </p>
              <Button
                variant="ghost"
                disabled={!query}
                onClick={() => setQuery("")}
              >
                Clear filters
              </Button>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger
              aria-label="Timeline settings"
              render={<Button variant="secondary" />}
            >
              <Settings2 size={15} aria-hidden="true" />
              <span className={styles.settingsLabel}>Settings</span>
            </PopoverTrigger>
            <PopoverContent align="end" className={styles.panel}>
              <PopoverTitle className={styles.panelTitle}>
                Timeline settings
              </PopoverTitle>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={highlightCritical}
                  onChange={(event) =>
                    setHighlightCritical(event.target.checked)
                  }
                />
                Highlight critical path
              </label>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={showDates}
                  onChange={(event) => setShowDates(event.target.checked)}
                />
                Show work dates
              </label>
              <div className={styles.actions}>
                <Button
                  variant="secondary"
                  disabled={!start}
                  onClick={() => {
                    if (start) {
                      setNavigationDate(parseLocalDate(start));
                    }
                  }}
                >
                  Jump to start
                </Button>
                <Button
                  variant="secondary"
                  disabled={state.loading}
                  onClick={() =>
                    void dispatch(loadSchedule({ projectId, runId }))
                  }
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  {state.loading ? "Refreshing…" : "Refresh"}
                </Button>
              </div>
              <p>
                Working-day dates
                {decodeDisplayText(
                  state.projection?.calendar
                    ? ` · ${state.projection.calendar.timezone}`
                    : "",
                )}
              </p>
              <p>
                Select a work name or double-click a bar for schedule details.
                Drag the calendar to pan.
              </p>
              <div className={styles.legend}>
                <span>
                  <span className="gantt-critical-symbol">◆</span> Critical work
                </span>
                <span>
                  <span className="gantt-standard-symbol">▬</span> Other work
                </span>
                <span>↳ Dependency</span>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </section>
      {query.trim() && (
        <div className={styles.filterStatus}>
          <span role="status">
            Search: “{decodeDisplayText(query)}” · {visibleItems.length} items
            shown
          </span>
          <Button variant="ghost" onClick={() => setQuery("")}>
            Clear
          </Button>
        </div>
      )}
      {state.projection?.hasMore && (
        <p role="status" className={styles.partial}>
          Partial schedule shown. Load more scheduled work below to see
          additional items and dependencies. Search covers loaded work only.
        </p>
      )}
      {state.loading && <p role="status">Loading schedule…</p>}
      {!!items.length && !visibleItems.length && (
        <p role="status" className={styles.noResults}>
          {state.projection?.hasMore
            ? `No loaded scheduled work matches “${decodeDisplayText(query)}”. Load more scheduled work to search additional pages, or clear the search to see loaded work.`
            : `No scheduled work matches “${decodeDisplayText(query)}”. Clear the search to see the full loaded schedule.`}
        </p>
      )}
      {!items.length && state.error ? null : !items.length &&
        !state.loading &&
        state.loaded ? (
        <div className="empty-state [border:1px_dashed_#dce2eb] [border-radius:10px] [background:#ffffff80] text-center [padding:65px_24px] [color:var(--muted)] [grid-column:1/-1] [&_svg]:[margin:auto] [&_svg]:[color:#8fa2bd] [&_h2]:[color:var(--ink)]">
          <h2>Your timeline is taking shape</h2>
          <p>Scheduled tasks will appear here when a timeline is available.</p>
        </div>
      ) : (
        <div
          className={`gantt-split ${styles.canvas}`}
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
                  style={{
                    paddingLeft: `calc(8px + ${Math.min(depth, 6)} * var(--gantt-indent, 14px))`,
                  }}
                >
                  {expandable ? (
                    <button
                      type="button"
                      className="gantt-toggle"
                      aria-label={decodeDisplayText(
                        `${collapsed.has(item.id) && !query.trim() ? "Expand" : "Collapse"} ${title}`,
                      )}
                      aria-expanded={!collapsed.has(item.id) || !!query.trim()}
                      onClick={() => {
                        setQuery("");
                        setCollapseExceptions((current) => {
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
                    className={`gantt-task-name ${styles.workName}`}
                    data-show-dates={showDates}
                    title={decodeDisplayText(
                      showDates
                        ? `${title} · ${dateFormat.format(parseLocalDate(item.earlyStart))} – ${dateFormat.format(parseLocalDate(item.earlyFinish))}`
                        : title,
                    )}
                    onClick={() => {
                      focusTask(item.id);
                      inspect(item.id);
                    }}
                    onDoubleClick={() => inspect(item.id)}
                  >
                    <span className={styles.rowTitle}>
                      {item.critical && (
                        <span
                          className="gantt-critical-symbol"
                          aria-label="Critical path"
                        >
                          ◆{" "}
                        </span>
                      )}
                      {decodeDisplayText(title)}
                    </span>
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
            className={`gantt ${styles.chart}`}
            aria-label="Read-only project schedule"
            aria-busy={state.loading}
            onScrollCapture={(event) => {
              // Native wheel/scrollbar movement does not emit scroll-chart commands.
              const target = event.target;
              if (
                target instanceof HTMLElement &&
                target.classList.contains("wx-chart") &&
                treePanel.current &&
                Math.abs(treePanel.current.scrollTop - target.scrollTop) > 1
              )
                treePanel.current.scrollTop = target.scrollTop;
            }}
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
                markers={[
                  { start: today, text: "Today", css: styles.todayMarker },
                ]}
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
                    format: (date: Date) => {
                      if (scale === "fit" && fitCellWidth < 28) return "";
                      if (
                        chartWidth < 360 &&
                        (scale === "fit" || scale === "day")
                      )
                        return String(date.getDate());
                      return date.toLocaleDateString("en-GB", {
                        day: scale === "month" ? undefined : "numeric",
                        month: "short",
                      });
                    },
                  },
                ]}
              />
            </Willow>
          </div>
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
      {!!items.length && (
        <footer className={styles.footer}>
          <span>
            {items.length} scheduled {items.length === 1 ? "item" : "items"} ·{" "}
            {state.projection?.dependencies.length ?? 0} dependencies
            {state.projection?.hasMore ? " · Partial schedule" : ""}
          </span>
          <span className={styles.footerLegend}>
            <span className="gantt-critical-symbol" aria-hidden="true">
              ◆
            </span>{" "}
            Critical work
            <span className="gantt-standard-symbol" aria-hidden="true">
              ▬
            </span>{" "}
            Other work
          </span>
        </footer>
      )}
      {selected && (
        <ScheduleInspector
          projectId={projectId}
          target={selected}
          runId={state.projection?.runId}
          onClose={() => setSelected(undefined)}
        />
      )}
    </div>
  );
}
