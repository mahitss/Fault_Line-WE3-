"use client";

import { useState, useEffect, useRef } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  Node,
  Edge,
  MarkerType,
  useReactFlow,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Scenario, NodeStatus } from "@/lib/graph-schema";

const NODE_STYLE: Record<NodeStatus, { bg: string; border: string; text: string; dot: string }> = {
  verified: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-800", dot: "bg-emerald-500" },
  fault: { bg: "bg-crimson-50", border: "border-crimson-200", text: "text-crimson-800", dot: "bg-crimson-500" },
  downstream_affected: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-800",
    dot: "bg-amber-500",
  },
  unverified: { bg: "bg-slate-50", border: "border-slate-200", text: "text-slate-600", dot: "bg-slate-400" },
};

interface GraphViewerProps {
  scenario?: Scenario;
  nodeStatuses: Record<string, string>;
}

const defaultNodes: Node[] = [];
const defaultEdges: Edge[] = [];

export function GraphViewer({ scenario, nodeStatuses }: GraphViewerProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const { fitView } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scenario) return;

    const initialNodes: Node[] = scenario.nodes.map((n) => ({
      id: n.id,
      type: "faultNode",
      position: { x: 100 + n.depth * 300, y: 100 + (n.isPrerequisite ? 0 : 150) },
      data: {
        label: n.label,
        summary: n.conceptSummary,
        status: n.status,
        isPrerequisite: n.isPrerequisite,
        depth: n.depth,
      },
    }));

    const initialEdges: Edge[] = scenario.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.relationship,
      animated: false,
      markerEnd: { type: MarkerType.Arrow, width: 12, height: 12, color: "#94a3b8" },
    }));

    setNodes(initialNodes);
    setEdges(initialEdges);
    fitView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);

  // Update node styles based on diagnosis statuses.
  useEffect(() => {
    if (!nodes.length) return;
    setNodes((nds) =>
      nds.map((n) => {
        const status = (nodeStatuses[n.id] ?? n.data.status) as NodeStatus;
        const style = NODE_STYLE[status] ?? NODE_STYLE.unverified;
        return {
          ...n,
          data: { ...n.data, status },
          className: `rounded-lg border p-3 shadow-sm ${style.bg} ${style.border}`,
        };
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeStatuses, nodes.length, setNodes]);

  const handleNodeClick = (_event: React.MouseEvent | React.TouchEvent, node: Node) => {
    setSelectedNodeId(node.id === selectedNodeId ? null : node.id);
  };

  if (!scenario) {
    return (
      <div className="h-[500px] bg-slate-50 rounded-lg border border-border flex items-center justify-center">
        <p className="text-slate-500 text-sm">Load a scenario to view the prerequisite fault graph.</p>
      </div>
    );
  }

  return (
    <div className="h-[600px] w-full rounded-lg border border-border overflow-hidden relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        panOnScroll
      >
        <Controls position="top-left" />
        <Background variant={["dots"] as any} gap={12} size={1} />
        <MiniMap position="bottom-right" />
      </ReactFlow>

      {selectedNodeId && scenario && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-border shadow-lg">
          <h3 className="font-semibold text-slate-900 mb-1">
            {scenario.nodes.find((n) => n.id === selectedNodeId)?.label ?? selectedNodeId}
          </h3>
          <p className="text-sm text-slate-700 mb-2">
            {scenario.nodes.find((n) => n.id === selectedNodeId)?.conceptSummary}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status</span>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${
              NODE_STYLE[
                (nodeStatuses[selectedNodeId] ?? "unverified") as NodeStatus
              ].text
            }`}>
              {nodeStatuses[selectedNodeId] ?? "unverified"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
