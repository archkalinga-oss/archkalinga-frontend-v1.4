"use client";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/shared/ui/collapsible";
import { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { Button } from "@/shared/ui/button";
export type ProjectionNode = { id: string; title: string; taskId?: string };
export type ProjectionEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
};
export function DependencyGraphCanvas({
  nodes,
  edges,
  onOpenTask,
}: {
  nodes: ProjectionNode[];
  edges: ProjectionEdge[];
  onOpenTask: (id: string) => void;
}) {
  const graph = useMemo(() => {
    const layout = new dagre.graphlib.Graph();
    layout.setGraph({ rankdir: "LR", ranksep: 120, nodesep: 50 });
    layout.setDefaultEdgeLabel(() => ({}));
    nodes.forEach((node) =>
      layout.setNode(node.id, { width: 210, height: 70 }),
    );
    const ids = new Set(nodes.map((node) => node.id));
    const visible: Edge[] = edges.filter(
      (edge) => ids.has(edge.source) && ids.has(edge.target),
    );
    visible.forEach((edge) => layout.setEdge(edge.source, edge.target));
    dagre.layout(layout);
    const arranged: Node[] = nodes.map((node) => {
      const point = layout.node(node.id);
      return {
        id: node.id,
        position: { x: point.x - 105, y: point.y - 35 },
        data: { label: node.title },
        className: "w-52.5 h-17.5",
      };
    });
    return { nodes: arranged, edges: visible };
  }, [nodes, edges]);
  return (
    <>
      {!nodes.length ? (
        <p>No items available in this view.</p>
      ) : (
        <>
          <div className="h-130 border border-(--border)">
            <ReactFlow
              nodes={graph.nodes}
              edges={graph.edges}
              nodesDraggable={false}
              nodesConnectable={false}
              fitView
              onNodeDoubleClick={(_, node) => {
                const target = nodes.find(
                  (item) => item.id === node.id,
                )?.taskId;
                if (target) onOpenTask(target);
              }}
            >
              <Background />
              <Controls />
            </ReactFlow>
          </div>
          <Collapsible>
            <CollapsibleTrigger>
              Accessible nodes and relationships
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              {nodes.map((node) => (
                <div key={node.id}>
                  {node.taskId ? (
                    <Button
                      variant="ghost"
                      onClick={() => onOpenTask(node.taskId!)}
                    >
                      {node.title}
                    </Button>
                  ) : (
                    <span>{node.title}</span>
                  )}
                </div>
              ))}
              <ul>
                {edges.map((edge) => (
                  <li key={edge.id}>
                    {nodes.find((node) => node.id === edge.source)?.title ??
                      "Restricted item"}{" "}
                    →{" "}
                    {nodes.find((node) => node.id === edge.target)?.title ??
                      "Restricted item"}
                    : {edge.label}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        </>
      )}
    </>
  );
}
