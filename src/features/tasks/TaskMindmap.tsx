"use client";
import { Button } from "@/shared/ui/button";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useAppSelector } from "@/store/hooks";
import type { Task } from "./taskTypes";
import { z } from "zod";
import { useMemo, useState, useEffect } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";

type Props = {
  tasks: Task[];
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
  const storageKey = userScopeId
    ? `archkal:mindmap:${userScopeId}:${projectId}`
    : undefined;
  const [initial] = useState(() => {
    try {
      const raw = storageKey ? sessionStorage.getItem(storageKey) : null;
      return raw
        ? z
            .object({
              viewport: z
                .object({
                  x: z.number(),
                  y: z.number(),
                  zoom: z.number().positive(),
                })
                .optional(),
            })
            .parse(JSON.parse(raw))
        : undefined;
    } catch {
      return undefined;
    }
  });
  const [viewport, setViewport] = useState(initial?.viewport);
  useEffect(() => {
    if (storageKey)
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ viewport }));
      } catch {
        /* Storage is optional; the live graph remains usable. */
      }
  }, [storageKey, viewport]);

  const graph = useMemo(() => {
    const layout = new dagre.graphlib.Graph();
    layout.setGraph({ rankdir: "LR", ranksep: 70, nodesep: 30 });
    layout.setDefaultEdgeLabel(() => ({}));
    const items = tasks;
    const ids = new Set(items.map((item) => item.id));
    items.forEach((item) =>
      layout.setNode(item.id, { width: 220, height: 70 }),
    );
    const edges: Edge[] = items
      .filter((item) => item.parentTaskId && ids.has(item.parentTaskId))
      .map((item) => ({
        id: `${item.parentTaskId}-${item.id}`,
        source: item.parentTaskId!,
        target: item.id,
      }));
    edges.forEach((edge) => layout.setEdge(edge.source, edge.target));
    dagre.layout(layout);
    const nodes: Node[] = items.map((item) => {
      const position = layout.node(item.id);
      return {
        id: item.id,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        position: { x: position.x - 110, y: position.y - 35 },
        data: {
          label: (
            <Button
              variant="unstyled"
              type="button"
              className="nodrag nopan mindmap-task-link border-0 border-none border-[currentColor] bg-transparent bg-none text-inherit [font:inherit] w-full min-h-10 cursor-pointer"
              onClick={() => onOpenTask(item.id)}
            >
              <span className="block text-left font-semibold">
                {item.title}
              </span>
              <span className="mt-2 block text-left text-[10px] text-slate-500">
                {item.stage?.toLowerCase().replaceAll("_", " ") ?? "Not set"}
                {item.percent === undefined
                  ? ""
                  : ` · ${item.percent}% complete`}
              </span>
            </Button>
          ),
        },
        className: `work-map-node w-55 min-h-17.5 stage-${item.stage?.toLowerCase().replaceAll("_", "-") ?? "restricted"}`,
      };
    });
    return { nodes, edges };
  }, [tasks, onOpenTask]);

  return (
    <div className="work-map-canvas h-[min(65vh,640px)] min-h-90 border border-solid border-[#e3e6eb] rounded-xl overflow-hidden bg-[#fff] bg-none [&_.work-map-node]:border [&_.work-map-node]:border-solid [&_.work-map-node]:border-[#e6dcc2] [&_.work-map-node]:bg-[#fffbee] [&_.work-map-node]:bg-none [&_.work-map-node]:rounded-[9px] [&_.work-map-node]:text-[#263244] [&_.work-map-node]:text-[13px] [&_.work-map-node]:grid [&_.work-map-node]:place-items-center [&_.work-map-node]:p-3 [&_.work-map-node.stage-in-progress]:bg-[#eef5ff] [&_.work-map-node.stage-in-progress]:bg-none [&_.work-map-node.stage-in-progress]:border-[#c7d9ed] [&_.work-map-node.stage-in-review]:bg-[#f6f0ff] [&_.work-map-node.stage-in-review]:bg-none [&_.work-map-node.stage-in-review]:border-[#ded0f0] [&_.work-map-node.stage-done]:bg-[#eef8f1] [&_.work-map-node.stage-done]:bg-none [&_.work-map-node.stage-done]:border-[#c8e3d0] [&_.react-flow\_\_edge-path]:stroke-[#c0c6cf]">
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        nodesDraggable={false}
        nodesConnectable={false}
        minZoom={0.25}
        maxZoom={1.75}
        fitViewOptions={{ padding: 0.25 }}
        fitView={!initial?.viewport}
        defaultViewport={initial?.viewport}
        onMoveEnd={(_, position) => setViewport(position)}
        onNodeDoubleClick={(_, node) => onOpenTask(node.id)}
      >
        <Background color="#cdd8c8" gap={22} size={1} />
        <MiniMap pannable zoomable nodeColor="#b0c5a8" maskColor="#f6f9f5aa" />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export default function TaskMindmap({
  tasks,
  projectId,
}: {
  tasks: Task[];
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
