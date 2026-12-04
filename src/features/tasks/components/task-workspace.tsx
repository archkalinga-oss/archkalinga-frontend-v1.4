"use client";
import { normalizeText } from "@/shared/lib/normalize-text";

import { successMessage, userMessage } from "@/shared/lib/user-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  interceptTaskLink,
  type PreviewTarget,
} from "./task-detail/task-preview";

import { Feedback } from "@/shared/components/feedback";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { Columns3, List, Network, Plus, Search } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { selectVisibleTasks } from "../selectors/task-selectors";
import { loadChecklistBoard, loadProjectTasks } from "../thunks/task-thunks";
import { ChecklistBoard } from "./checklist-board";
import { TaskCreateDialog } from "./task-create-dialog";
import { TaskListFilters, type TaskListFilter } from "./task-list-filters";
import { TaskTable } from "./task-table";
const TaskMindmap = dynamic(() => import("./task-mindmap"), {
  ssr: false,
  loading: () => <p>Loading mindmap…</p>,
});
const views = [
  ["list", "List", List],
  ["board", "Kanban", Columns3],
  ["mindmap", "Mindmap", Network],
] as const;
export function TaskWorkspace({ projectId }: { projectId: string }) {
  const params = useSearchParams();
  const view = params.get("view") ?? "list";
  const dispatch = useAppDispatch();
  const tasks = useAppSelector(selectVisibleTasks);

  const state = useAppSelector((s) => s.tasks);
  const search = params.get("filter") ?? "";
  const stageFilter = params.get("stage") ?? undefined;
  function updateFilter(value: TaskListFilter) {
    const next = new URLSearchParams(window.location.search);
    if (value.search) next.set("filter", value.search);
    else next.delete("filter");
    if (value.stage) next.set("stage", value.stage);
    else next.delete("stage");
    window.history.replaceState(null, "", `?${next}`);
  }
  function viewLink(view: string) {
    const next = new URLSearchParams(params.toString());
    next.set("view", view);
    return `/projects/${projectId}/tasks?${next.toString()}`;
  }
  const router = useRouter();
  useEffect(() => {
    if (view === "gantt") {
      const next = new URLSearchParams(params.toString());
      next.delete("view");
      router.replace(`/projects/${projectId}?${next.toString()}#timeline`);
    }
  }, [params, projectId, router, view]);
  function openWork(target: PreviewTarget) {
    const origin = window.location.pathname + window.location.search;
    sessionStorage.setItem(`work-scroll:${origin}`, String(window.scrollY));
    const query = new URLSearchParams({ returnTo: origin });
    if (target.section) query.set("section", target.section);
    router.push(
      `/projects/${projectId}/tasks/${target.taskId}${target.itemId ? `/checklists/${target.itemId}` : ""}?${query}`,
    );
  }
  useEffect(() => {
    const origin = window.location.pathname + window.location.search;
    const saved = sessionStorage.getItem(`work-scroll:${origin}`);
    if (saved && !state.tree.loading && tasks.length > 0) {
      window.scrollTo(0, Number(saved));
      sessionStorage.removeItem(`work-scroll:${origin}`);
    }
  }, [state.tree.loading, tasks.length]);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    const request = dispatch(loadProjectTasks({ projectId }));
    return () => request.abort();
  }, [dispatch, projectId, state.version]);
  useEffect(() => {
    if (view === "board") {
      const request = dispatch(loadChecklistBoard({ projectId }));
      return () => request.abort();
    }
  }, [dispatch, projectId, view, state.version]);
  const visible = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(search.toLowerCase()) &&
          (!stageFilter || t.stage === stageFilter),
      ),
    [tasks, search, stageFilter],
  );
  return (
    <section
      className="task-workspace"
      onClickCapture={(event) => {
        if (!(event.target as Element).closest("[data-work-preview]"))
          interceptTaskLink(event, projectId, openWork);
      }}
    >
      <div className="page-heading flex justify-between items-center [gap:18px] [margin-bottom:26px] [&_p]:[margin-bottom:0] [@media(max-width:760px)]:[align-items:flex-start]">
        <div>
          <h1>Information</h1>
          <p className="muted [color:var(--muted)]">
            Plan, organize, and follow your team’s work.
          </p>
        </div>
        <Button
          type="button"
          className="primary [background:var(--navy)] [color:white] [border-color:var(--navy)]"
          onClick={() => setCreating(true)}
        >
          <Plus size={15} />
          Add task
        </Button>
      </div>
      <div
        className="workspace-viewbar"
        role="navigation"
        aria-label="Information views"
      >
        {views.map(([key, label, Icon]) => (
          <Link
            key={key}
            href={viewLink(key)}
            aria-current={view === key ? "page" : undefined}
          >
            <Icon size={16} />
            {normalizeText(label)}
          </Link>
        ))}
      </div>
      {view !== "board" && view !== "gantt" && (
        <div className="toolbar flex justify-between items-center [gap:16px] [margin-bottom:20px] flex-wrap [&_input]:[width:250px] [@media(max-width:760px)]:[&_input]:w-full">
          {view === "list" && (
            <label className="workspace-search">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only absolute [width:1px] [height:1px] [padding:0] [margin:-1px] overflow-hidden [clip:rect(0,_0,_0,_0)] [white-space:nowrap] border-0">
                Search tasks
              </span>
              <Input
                value={search}
                onChange={(e) =>
                  updateFilter({ search: e.target.value, stage: stageFilter })
                }
                placeholder="Search tasks…"
                aria-label="Search tasks"
              />
            </label>
          )}
          {(view === "list" || view === "mindmap") && (
            <TaskListFilters
              value={{ search, stage: stageFilter }}
              onChange={updateFilter}
            />
          )}
          <span className="workspace-result-count">
            {normalizeText(
              view === "gantt"
                ? "Project timeline"
                : view === "board"
                  ? ""
                  : state.tree.error
                    ? ""
                    : `${visible.length} ${visible.length === 1 ? "task" : "tasks"} shown`,
            )}
          </span>
        </div>
      )}
      {state.error && view !== "board" && (
        <p
          role="alert"
          className="error [padding:12px_15px] [background:#fff0ef] [color:#a33e3b] [border:1px_solid_#f5d8d5] [border-radius:7px] [overflow-wrap:anywhere]"
        >
          {userMessage(
            state.error,
            "We couldn’t complete that just now. Please try again.",
          )}
        </p>
      )}
      {state.notice && view !== "board" && (
        <p
          role="status"
          className="notice [padding:11px_15px] [background:#edf6ef] [color:#397a50] [border-radius:7px]"
        >
          {successMessage(state.notice)}
        </p>
      )}
      {view === "board" ? (
        <ChecklistBoard onOpenWork={openWork} projectId={projectId} />
      ) : (
        <>
          {state.tree.error && (
            <Feedback
              message={state.tree.error}
              fallback="Your tasks couldn’t be loaded. Let’s try again."
              busy={state.tree.loading}
              onRetry={() => void dispatch(loadProjectTasks({ projectId }))}
            />
          )}
          {state.tree.error && !tasks.length ? null : view === "mindmap" ? (
            <TaskMindmap tasks={visible} projectId={projectId} />
          ) : (
            <TaskTable
              tasks={visible}
              projectId={projectId}
              loading={state.tree.loading || !!state.tree.error}
              search={search}
            />
          )}
          {state.tree.loading && <p role="status">Loading tasks…</p>}
          {state.tree.hasMore && (
            <div className="pagination flex justify-center [gap:10px] [margin-top:22px]">
              <Button
                type="button"
                variant="secondary"
                disabled={state.tree.loading}
                onClick={() =>
                  void dispatch(
                    loadProjectTasks({
                      projectId,
                      offset: state.tree.nextOffset ?? 0,
                    }),
                  )
                }
              >
                Load more tasks
              </Button>
            </div>
          )}
        </>
      )}
      {creating && (
        <TaskCreateDialog
          projectId={projectId}
          onClose={() => setCreating(false)}
        />
      )}
    </section>
  );
}
