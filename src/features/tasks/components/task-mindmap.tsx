"use client";
import { decodeDisplayText, normalizeText } from "@/shared/lib/normalize-text";
import { formatLabel } from "@/shared/lib/normalize-text";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import dagre from "@dagrejs/dagre";
import {
  applyNodeChanges,
  Background,
  Controls,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type OnNodesChange,
  type OnNodeDrag,
  type ReactFlowProps,
  type ReactFlowInstance,
} from "@xyflow/react";
import { GripHorizontal, Maximize, Minimize } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TaskSummary } from "../interfaces/task-types";
import { mindmapSchema } from "../schemas/mindmap.schema";
import { setMindmapExpanded } from "../slices/task-slice";
import { loadTask } from "../thunks/task-thunks";
import { expandMindmap } from "../utils/expand-mindmap";
import { searchMindmap } from "../utils/search-mindmap";
import { buildMindmapTree } from "../utils/mindmap-tree";

// Keep pointer-frequency updates inside the canvas. Apply every React Flow
// change, including measurements and selection, without rebuilding graph nodes.
function MindmapFlow({ nodes = [], ...props }: ReactFlowProps) {
  const [state, setState] = useState({ source: nodes, nodes });
  if (state.source !== nodes) {
    setState({ source: nodes, nodes });
  }
  const onNodesChange = useCallback<OnNodesChange>((changes) => {
    setState((current) => ({
      ...current,
      nodes: applyNodeChanges(changes, current.nodes),
    }));
  }, []);
  return (
    <ReactFlow {...props} nodes={state.nodes} onNodesChange={onNodesChange} />
  );
}

type Props = {
  tasks: TaskSummary[];
  projectId: string;
  onOpenTask: (id: string) => void;
  userScopeId?: string;
};
function TaskMindmapView(props: Props) {
  return (
    <ProjectMindmap
      key={`${props.userScopeId ?? "session"}:${props.projectId}`}
      {...props}
    />
  );
}
function ProjectMindmap({ tasks, projectId, onOpenTask, userScopeId }: Props) {
  const router = useRouter();
  const storageKey = userScopeId
    ? `archkal:mindmap:${userScopeId}:${projectId}`
    : undefined;
  const [initial] = useState(() => {
    try {
      const raw = storageKey ? sessionStorage.getItem(storageKey) : null;
      return raw ? mindmapSchema.parse(JSON.parse(raw)) : undefined;
    } catch {
      return undefined;
    }
  });
  const [direction, setDirection] = useState<"LR" | "TB">(
    initial?.direction ?? "LR",
  );
  const [positions, setPositions] = useState<
    NonNullable<ReturnType<typeof mindmapSchema.parse>["positions"]>
  >(initial?.positions ?? {});
  const onNodeDragStop = useCallback<OnNodeDrag>(
    (_event, _node, movedNodes) => {
      setPositions((current) => ({
        ...current,
        [direction]: {
          ...current[direction],
          ...Object.fromEntries(
            movedNodes.map((node) => [node.id, node.position]),
          ),
        },
      }));
    },
    [direction],
  );
  const [flow, setFlow] = useState<ReactFlowInstance | null>(null);
  const [viewport, setViewport] = useState(initial?.viewport);
  useEffect(() => {
    if (storageKey)
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ viewport, direction, positions }),
        );
      } catch {
        /* Storage is optional; the live graph remains usable. */
      }
  }, [storageKey, viewport, direction, positions]);

  const dispatch = useAppDispatch();
  const taskState = useAppSelector((state) => state.tasks);
  const projectName = useAppSelector(
    (state) =>
      (state.projects.current?.id === projectId
        ? state.projects.current.name
        : undefined) ??
      state.projects.projects.find((entry) => entry.project.id === projectId)
        ?.project.name ??
      "Project",
  );
  const savedExpanded = taskState.mindmapExpandedByProject[projectId];
  const expanded = useMemo(
    () => new Set(savedExpanded ?? [`project:${projectId}`]),
    [savedExpanded, projectId],
  );
  const setExpanded = useCallback(
    (update: Set<string> | ((current: Set<string>) => Set<string>)) => {
      dispatch((dispatch, getState) => {
        const saved = getState().tasks.mindmapExpandedByProject[projectId];
        const next =
          typeof update === "function"
            ? update(new Set(saved ?? [`project:${projectId}`]))
            : update;
        dispatch(setMindmapExpanded({ projectId, nodeIds: [...next] }));
      });
    },
    [dispatch, projectId],
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchScope = `${taskState.version}:${tasks
    .map((task) => task.id)
    .sort()
    .join(",")}`;
  const [searchReady, setSearchReady] = useState("");
  const [searchFailures, setSearchFailures] = useState(0);
  const searchRequest = useRef<AbortController | null>(null);
  const [searchTarget, setSearchTarget] = useState<{
    id: string;
    request: number;
  } | null>(null);
  const searchTree = useMemo(
    () =>
      buildMindmapTree(
        tasks,
        taskState.entities,
        taskState.taskChecklistIds,
        taskState.checklists,
        new Set([
          `project:${projectId}`,
          ...tasks.map((task) => `task:${task.id}`),
          ...Object.keys(taskState.entities).map((id) => `task:${id}`),
          ...Object.keys(taskState.checklists).map((id) => `checklist:${id}`),
        ]),
        { id: projectId, title: projectName },
      ),
    [
      tasks,
      taskState.entities,
      taskState.taskChecklistIds,
      taskState.checklists,
      projectId,
      projectName,
    ],
  );
  const searchResults = useMemo(
    () => searchMindmap(searchTree, searchQuery),
    [searchTree, searchQuery],
  );
  const expansionRequest = useRef<AbortController | null>(null);
  const [expandingAll, setExpandingAll] = useState(false);
  const [expansionNotice, setExpansionNotice] = useState("");
  const [fitRequest, setFitRequest] = useState(0);
  const canvasRef = useRef<HTMLDivElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenPending, setFullscreenPending] = useState(false);
  const [fullscreenError, setFullscreenError] = useState("");
  useEffect(() => {
    const canvas = canvasRef.current;
    let wasFullscreen = false;
    const syncFullscreen = () => {
      const active = document.fullscreenElement === canvas;
      setFullscreen(active);
      if (active || wasFullscreen) setFitRequest((value) => value + 1);
      if (wasFullscreen && !active) fullscreenButtonRef.current?.focus();
      wasFullscreen = active;
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      if (canvas && document.fullscreenElement === canvas) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);
  const toggleFullscreen = async () => {
    const canvas = canvasRef.current;
    if (!canvas || fullscreenPending) return;
    setFullscreenError("");
    setFullscreenPending(true);
    try {
      if (document.fullscreenElement === canvas)
        await document.exitFullscreen();
      else if (canvas.requestFullscreen) await canvas.requestFullscreen();
      else setFullscreenError("Fullscreen is unavailable in this browser.");
    } catch {
      setFullscreenError("Could not open fullscreen. Please try again.");
    } finally {
      setFullscreenPending(false);
    }
  };
  useEffect(
    () => () => {
      expansionRequest.current?.abort();
      searchRequest.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (!fitRequest || !flow) return;
    const frame = requestAnimationFrame(() => {
      void flow.fitView({
        padding: 0.25,
        duration: 300,
        minZoom: 0.02,
        maxZoom: 1,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [fitRequest, flow]);
  const cancelExpansion = useCallback(() => {
    expansionRequest.current?.abort();
    expansionRequest.current = null;
    setExpandingAll(false);
    setExpansionNotice("");
  }, []);
  const loadBranch = async (taskId: string, signal: AbortSignal) => {
    const ids = taskState.taskChecklistIds[taskId];
    const task = taskState.entities[taskId];
    if (
      ids !== undefined &&
      task?.children &&
      ids.every((id) => taskState.checklists[id])
    ) {
      return {
        children: task.children,
        checklist: ids.map((id) => taskState.checklists[id]),
      };
    }
    return dispatch(loadTask({ projectId, taskId }, { signal })).unwrap();
  };
  const prepareSearch = async (retry = false) => {
    if (searchRequest.current || (searchReady === searchScope && !retry))
      return;
    const controller = new AbortController();
    searchRequest.current = controller;
    setSearchLoading(true);
    setSearchFailures(0);
    try {
      const result = await expandMindmap(
        projectId,
        tasks.map((task) => task.id),
        (taskId) => loadBranch(taskId, controller.signal),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setSearchReady(searchScope);
      setSearchFailures(result.failed.length);
    } finally {
      if (searchRequest.current === controller) {
        searchRequest.current = null;
        setSearchLoading(false);
      }
    }
  };
  const revealResult = (result: (typeof searchResults)[number]) => {
    cancelExpansion();
    setExpanded(
      (current) =>
        new Set([
          ...current,
          ...result.path.slice(0, -1).map((item) => item.id),
        ]),
    );
    setSearchTarget((current) => ({
      id: result.item.id,
      request: (current?.request ?? 0) + 1,
    }));
    setSearchOpen(false);
  };
  const expandAll = async () => {
    if (expansionRequest.current) return;
    const controller = new AbortController();
    expansionRequest.current = controller;
    setExpandingAll(true);
    setSearchTarget(null);
    setExpansionNotice("");
    try {
      const result = await expandMindmap(
        projectId,
        tasks.map((task) => task.id),
        (taskId) => loadBranch(taskId, controller.signal),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setExpanded(result.expanded);
      setFitRequest((value) => value + 1);
      setExpansionNotice(
        result.failed.length
          ? `Could not load ${result.failed.length} task${result.failed.length === 1 ? "" : "s"}. Select Expand all to retry.`
          : "Full tree expanded.",
      );
    } finally {
      if (expansionRequest.current === controller) {
        expansionRequest.current = null;
        setExpandingAll(false);
      }
    }
  };
  const toggle = useCallback(
    (id: string, taskId?: string) => {
      cancelExpansion();
      setSearchTarget(null);
      setExpanded((current) => {
        const next = new Set(current);
        if (next.has(id) && !(taskId && taskState.detailErrors[taskId]))
          next.delete(id);
        else next.add(id);
        return next;
      });
      if (
        taskId &&
        taskState.taskChecklistIds[taskId] === undefined &&
        !taskState.detailLoading[taskId]
      ) {
        void dispatch(loadTask({ projectId, taskId }));
      }
    },
    [
      dispatch,
      cancelExpansion,
      projectId,
      taskState.taskChecklistIds,
      taskState.detailLoading,
      taskState.detailErrors,
      setExpanded,
    ],
  );
  const graph = useMemo(() => {
    const layout = new dagre.graphlib.Graph();
    layout.setGraph({ rankdir: direction, ranksep: 90, nodesep: 36 });
    layout.setDefaultEdgeLabel(() => ({}));
    const tree = buildMindmapTree(
      tasks,
      taskState.entities,
      taskState.taskChecklistIds,
      taskState.checklists,
      expanded,
      { id: projectId, title: projectName },
    );
    const items = tree.items;
    items.forEach((item) =>
      layout.setNode(item.id, { width: 248, height: 172 }),
    );
    const edges: Edge[] = tree.links.map((link) => ({
      ...link,
      id: `${link.source}-${link.target}`,
      type: "smoothstep",
      style: { stroke: "#a7b7ae", strokeWidth: 1.5 },
    }));
    edges.forEach((edge) => layout.setEdge(edge.source, edge.target));
    dagre.layout(layout);
    const nodes: Node[] = items.map((item) => {
      const position = layout.node(item.id);
      return {
        id: item.id,
        dragHandle: ".mindmap-drag-handle",
        sourcePosition: direction === "LR" ? Position.Right : Position.Bottom,
        targetPosition: direction === "LR" ? Position.Left : Position.Top,
        position: { x: position.x - 124, y: position.y - 86 },
        style: { width: 248, height: 172 },
        data: {
          label: (
            <div className="flex h-full flex-col">
              <div
                className="mindmap-drag-handle flex h-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-t-xl text-slate-400 hover:bg-black/5 active:cursor-grabbing"
                title="Drag to move node"
                aria-hidden="true"
              >
                <GripHorizontal size={16} />
              </div>
              <Button
                variant="unstyled"
                type="button"
                className="nodrag nopan mindmap-task-link flex min-h-0 w-full flex-1 cursor-pointer flex-col rounded-lg border-0 bg-transparent p-3 text-left text-inherit outline-offset-4 hover:bg-black/3 focus-visible:outline-2 focus-visible:outline-[#38634e]"
                title={decodeDisplayText(item.title)}
                aria-label={decodeDisplayText(
                  `Open ${item.kind}: ${item.title}`,
                )}
                onClick={() =>
                  item.kind === "project"
                    ? router.push(`/projects/${projectId}`)
                    : item.checklistId
                      ? router.push(
                          `/projects/${projectId}/tasks/${item.taskId}/checklists/${item.checklistId}`,
                        )
                      : onOpenTask(item.taskId)
                }
              >
                <span className="mb-2 text-[10px] font-semibold uppercase tracking-wider opacity-65">
                  {item.kind === "project"
                    ? "Project"
                    : item.kind === "checklist"
                      ? "Checklist · "
                      : "Task · "}
                  {item.kind !== "project" &&
                    ((item.stage ? formatLabel(item.stage) : undefined) ??
                      "Not set")}
                </span>
                <span className="line-clamp-2 text-left text-[13px] font-semibold leading-5">
                  {decodeDisplayText(item.title)}
                </span>
                {item.kind === "project" ? (
                  <span className="mt-auto pt-2 text-[11px] opacity-70">
                    All root tasks branch from this project
                  </span>
                ) : (
                  <span className="mt-auto flex w-full items-center gap-3 pt-2">
                    <span
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/8"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-full bg-[#527c65]"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.percent ?? 0))}%`,
                        }}
                      />
                    </span>
                    <span className="text-[10px] tabular-nums opacity-70">
                      {decodeDisplayText(
                        item.percent === undefined
                          ? "Progress unavailable"
                          : `${item.percent}%`,
                      )}
                    </span>
                  </span>
                )}
              </Button>
              {item.expandable ? (
                <Button
                  variant="unstyled"
                  className="nodrag nopan mx-3 mb-2 rounded border border-slate-200 bg-white/70 px-2 py-1 text-left text-[11px] text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
                  aria-expanded={expanded.has(item.id)}
                  disabled={
                    item.kind === "task" && taskState.detailLoading[item.taskId]
                  }
                  onClick={() =>
                    toggle(
                      item.id,
                      item.kind === "task" ? item.taskId : undefined,
                    )
                  }
                >
                  {item.kind === "task" && taskState.detailLoading[item.taskId]
                    ? "Loading…"
                    : item.kind === "task" &&
                        taskState.detailErrors[item.taskId]
                      ? "Retry loading"
                      : expanded.has(item.id)
                        ? "− Collapse"
                        : item.kind === "project"
                          ? "+ Show root tasks"
                          : item.kind === "checklist"
                            ? "+ Show branch task"
                            : "+ Show checklists & tasks"}
                </Button>
              ) : (
                <span className="px-3 pb-2 text-[10px] text-slate-400">
                  {item.kind === "checklist"
                    ? "No branch task"
                    : item.kind === "project"
                      ? "No tasks to map"
                      : "No checklists or subtasks"}
                </span>
              )}
            </div>
          ),
        },
        className: `work-map-node ${item.id === searchTarget?.id ? "ring-4 ring-amber-400 ring-offset-2" : ""} ${item.kind === "project" ? "!border-[#38634e] !bg-[#e8f2eb]" : ""} ${item.kind === "checklist" ? "!border-dashed" : ""} w-55 min-h-17.5 stage-${item.stage?.toLowerCase().replaceAll("_", "-") ?? "restricted"}`,
      };
    });
    return { nodes, edges };
  }, [
    tasks,
    onOpenTask,
    direction,
    taskState,
    expanded,
    toggle,
    router,
    projectId,
    projectName,
    searchTarget,
  ]);
  const nodes = useMemo(
    () =>
      graph.nodes.map((node) => ({
        ...node,
        position: positions[direction]?.[node.id] ?? node.position,
      })),
    [graph.nodes, positions, direction],
  );
  // Project changes clear task details. Rehydrate only visible, saved open branches.
  useEffect(() => {
    for (const node of graph.nodes) {
      if (!node.id.startsWith("task:") || !expanded.has(node.id)) continue;
      const taskId = node.id.slice("task:".length);
      if (
        taskState.taskChecklistIds[taskId] === undefined &&
        !taskState.detailLoading[taskId] &&
        !taskState.detailErrors[taskId]
      ) {
        void dispatch(loadTask({ projectId, taskId }));
      }
    }
  }, [
    dispatch,
    graph.nodes,
    expanded,
    projectId,
    taskState.taskChecklistIds,
    taskState.detailLoading,
    taskState.detailErrors,
  ]);
  const targetNode = nodes.find((node) => node.id === searchTarget?.id);
  const targetX = targetNode?.position.x;
  const targetY = targetNode?.position.y;
  const centeredSearch = useRef<typeof searchTarget>(null);
  useEffect(() => {
    if (
      !searchTarget ||
      centeredSearch.current === searchTarget ||
      !flow ||
      targetX === undefined ||
      targetY === undefined
    )
      return;
    const frame = requestAnimationFrame(() => {
      centeredSearch.current = searchTarget;
      void flow.setCenter(targetX + 124, targetY + 86, {
        zoom: 1,
        duration: 400,
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [searchTarget, flow, targetX, targetY]);

  return (
    <div
      ref={canvasRef}
      className="work-map-canvas [&:fullscreen]:h-dvh [&:fullscreen]:w-screen [&:fullscreen]:min-h-0 [&:fullscreen]:rounded-none relative h-[min(70vh,720px)] min-h-100 overflow-hidden rounded-xl border border-[#e3e6eb] bg-[#fafcfb] [&_.work-map-node]:rounded-xl [&_.work-map-node]:border-[#dce3dd] [&_.work-map-node]:bg-white [&_.work-map-node]:p-0 [&_.work-map-node]:text-[#263244] [&_.work-map-node]:shadow-sm [&_.work-map-node.stage-in-progress]:border-[#bcd4ed] [&_.work-map-node.stage-in-progress]:bg-[#f0f6ff] [&_.work-map-node.stage-in-review]:border-[#ded0f0] [&_.work-map-node.stage-in-review]:bg-[#f8f3ff] [&_.work-map-node.stage-done]:border-[#c8e3d0] [&_.work-map-node.stage-done]:bg-[#f0f9f3]"
    >
      <MindmapFlow
        key={direction}
        onInit={setFlow}
        nodes={nodes}
        onNodeDragStop={onNodeDragStop}
        edges={graph.edges}
        nodesDraggable
        nodesConnectable={false}
        minZoom={0.02}
        maxZoom={1.75}
        fitViewOptions={{ padding: 0.25 }}
        fitView={
          direction !== (initial?.direction ?? "LR") || !initial?.viewport
        }
        defaultViewport={
          direction === (initial?.direction ?? "LR")
            ? initial?.viewport
            : undefined
        }
        onMoveEnd={(_, position) => setViewport(position)}
      >
        <Panel
          position="top-left"
          className="!m-3 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white/95 p-2 shadow-sm"
        >
          <div className="nodrag nopan relative w-64 max-w-full">
            <Input
              type="search"
              aria-label="Search tasks and checklists"
              placeholder="Search tasks and checklists…"
              value={searchQuery}
              onChange={(event) => {
                const query = event.target.value;
                setSearchQuery(query);
                setSearchOpen(true);
                setSearchTarget(null);
                if (query.trim()) void prepareSearch();
              }}
              onFocus={() => {
                setSearchOpen(true);
                if (searchQuery.trim()) void prepareSearch();
              }}
              onBlur={(event) => {
                if (
                  !event.currentTarget.parentElement?.contains(
                    event.relatedTarget,
                  )
                )
                  setSearchOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.stopPropagation();
                  setSearchOpen(false);
                }
                if (
                  event.key === "Enter" &&
                  !searchLoading &&
                  searchResults[0]
                ) {
                  event.preventDefault();
                  revealResult(searchResults[0]);
                }
              }}
            />
            {searchOpen && searchQuery.trim() && (
              <div
                className="nowheel absolute left-0 top-full z-20 mt-2 max-h-[min(45vh,360px)] w-80 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg"
                onBlur={(event) => {
                  if (
                    !event.currentTarget.parentElement?.contains(
                      event.relatedTarget,
                    )
                  )
                    setSearchOpen(false);
                }}
              >
                <p role="status" className="px-2 py-1 text-xs text-slate-500">
                  {decodeDisplayText(
                    searchLoading
                      ? "Searching all task branches…"
                      : `${searchResults.length} ${searchResults.length === 1 ? "result" : "results"}`,
                  )}
                </p>
                {searchFailures > 0 && (
                  <div className="px-2 py-1 text-xs text-amber-800">
                    Some branches could not load.{" "}
                    <Button
                      variant="ghost"
                      onClick={() => void prepareSearch(true)}
                    >
                      Retry search
                    </Button>
                  </div>
                )}
                {!searchLoading && searchResults.length === 0 && (
                  <p className="px-2 py-3 text-sm text-slate-600">
                    No matching tasks or checklists.
                  </p>
                )}
                <ul aria-label="Mindmap search results">
                  {searchResults.slice(0, 30).map((result) => (
                    <li key={result.item.id}>
                      <Button
                        variant="unstyled"
                        disabled={searchLoading}
                        className="block w-full rounded-md px-2 py-2 text-left hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
                        onClick={() => revealResult(result)}
                      >
                        <span className="block text-[10px] font-semibold uppercase text-slate-500">
                          {normalizeText(result.item.kind)}
                        </span>
                        <span className="block text-sm font-semibold text-slate-800">
                          {decodeDisplayText(result.item.title)}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {decodeDisplayText(
                            result.path
                              .slice(0, -1)
                              .map((item) => item.title)
                              .join(" › "),
                          )}
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
                {searchResults.length > 30 && (
                  <p className="px-2 py-1 text-xs text-slate-500">
                    Showing the first 30 results. Refine your search to see
                    more.
                  </p>
                )}
              </div>
            )}
          </div>
          <span className="px-2 text-xs font-semibold text-slate-600">
            {tasks.length} {tasks.length === 1 ? "task" : "tasks"} ·{" "}
            {graph.nodes.length} visible nodes
          </span>
          <Button
            variant="secondary"
            onClick={() => void expandAll()}
            disabled={expandingAll || tasks.length === 0}
          >
            {expandingAll ? "Expanding…" : "Expand all"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              cancelExpansion();
              setSearchTarget(null);
              setExpanded(new Set());
            }}
          >
            Collapse all
          </Button>
          <span role="status" className="text-xs text-slate-600">
            {decodeDisplayText(
              expandingAll ? "Loading task branches…" : expansionNotice,
            )}
          </span>
          <Button
            variant="secondary"
            onClick={() => setDirection(direction === "LR" ? "TB" : "LR")}
            aria-label={decodeDisplayText(
              `Switch to ${direction === "LR" ? "vertical" : "horizontal"} layout`,
            )}
          >
            {direction === "LR" ? "Vertical layout" : "Horizontal layout"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setPositions((current) => ({ ...current, [direction]: {} }));
              setFitRequest((value) => value + 1);
            }}
          >
            Reset layout
          </Button>
          <Button
            variant="ghost"
            onClick={() => void flow?.fitView({ padding: 0.25, duration: 300 })}
          >
            Fit to view
          </Button>
          <Button
            ref={fullscreenButtonRef}
            variant="secondary"
            onClick={() => void toggleFullscreen()}
            disabled={fullscreenPending}
            aria-pressed={fullscreen}
            title={decodeDisplayText(
              fullscreen
                ? "Exit fullscreen (Esc)"
                : "Explore tree in fullscreen",
            )}
          >
            {fullscreen ? (
              <Minimize size={14} aria-hidden="true" />
            ) : (
              <Maximize size={14} aria-hidden="true" />
            )}
            {fullscreen ? "Exit fullscreen" : "Fullscreen"}
          </Button>
          {fullscreenError && (
            <span role="alert" className="text-xs text-red-700">
              {decodeDisplayText(fullscreenError)}
            </span>
          )}
        </Panel>
        <Background color="#d4dfd7" gap={24} size={1} />
        <MiniMap
          pannable
          zoomable
          nodeColor="#a7c0ae"
          maskColor="#f6f9f5cc"
          className="hidden sm:block"
        />
        <Controls showInteractive={false} showFitView={false} />
      </MindmapFlow>
    </div>
  );
}

export default function TaskMindmap({
  tasks,
  projectId,
}: {
  tasks: TaskSummary[];
  projectId: string;
}) {
  const router = useRouter();
  const userScopeId = useAppSelector((s) => s.identity.profile?.id);
  const onOpenTask = useCallback(
    (id: string) => router.push(`/projects/${projectId}/tasks/${id}`),
    [router, projectId],
  );
  return (
    <TaskMindmapView
      tasks={tasks}
      projectId={projectId}
      userScopeId={userScopeId}
      onOpenTask={onOpenTask}
    />
  );
}
