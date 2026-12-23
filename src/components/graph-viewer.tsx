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
  customNodes?: any[];
  customEdges?: any[];
}

const defaultNodes: Node[] = [];
const defaultEdges: Edge[] = [];

const LEGEND_ITEMS: Array<{ label: string; className: string }> = [
  { label: "Verified", className: "bg-emerald-100 text-emerald-800 border border-emerald-200" },
  { label: "Root Fault", className: "bg-red-100 text-red-700 border border-red-200" },
  { label: "Downstream", className: "bg-amber-100 text-amber-800 border border-amber-200" },
  { label: "Unverified", className: "bg-slate-100 text-slate-600 border border-slate-200" },
];

export function GraphViewer({ scenario, nodeStatuses, customNodes, customEdges }: GraphViewerProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(defaultNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(defaultEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Priority: custom nodes (from custom input synthesis) > seeded scenario nodes.
    if (customNodes && customNodes.length > 0) {
      const initialNodes: Node[] = customNodes.map((n, i) => ({
        id: n.id,
        type: "faultNode",
        position: { x: 100 + (n.depth ?? 1) * 300, y: 100 + (n.isPrerequisite ? 0 : 150) },
        data: {
          label: n.label,
          summary: n.conceptSummary,
          status: n.status ?? "unverified",
          isPrerequisite: n.isPrerequisite,
          depth: n.depth,
        },
      }));

      const initialEdges: Edge[] = (customEdges || []).map((e, i) => ({
        id: e.id || `e-${i}`,
        source: e.source,
        target: e.target,
        label: e.relationship,
        animated: false,
        markerEnd: { type: MarkerType.Arrow, width: 12, height: 12, color: "#94a3b8" },
      }));

      setNodes(initialNodes);
      setEdges(initialEdges);
      return;
    }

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario, customNodes, customEdges]);

  // Update node styles + edge animations based on diagnosis statuses.
  useEffect(() => {
    if (!nodes.length) return;

    const faultOrDownstream = new Set(
      Object.entries(nodeStatuses)
        .filter(([, s]) => s === "fault" || s === "downstream_affected")
        .map(([n]) => n)
    );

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

    setEdges((eds) =>
      eds.map((e) => {
        const isFaultPath =
          faultOrDownstream.has(e.source) || faultOrDownstream.has(e.target);
        return {
          ...e,
          animated: isFaultPath,
          style: isFaultPath
            ? { stroke: "#ef4444", strokeWidth: 2, strokeDasharray: "5 5" }
            : { stroke: "#94a3b8", strokeWidth: 1.5 },
          markerEnd: isFaultPath
            ? { type: MarkerType.Arrow, width: 14, height: 14, color: "#ef4444" }
            : { type: MarkerType.Arrow, width: 12, height: 12, color: "#94a3b8" },
        };
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeStatuses, nodes.length, setNodes]);

  // Escape key handler: close node inspector panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedNodeId(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodeId]);

  const handleNodeClick = (_event: React.MouseEvent | React.TouchEvent, node: Node) => {
    setSelectedNodeId(node.id === selectedNodeId ? null : node.id);
  };

  // Determine which scenario object to use for node inspector (custom or seeded).
  const activeScenario = scenario || (customNodes ? { nodes: customNodes as any[] } : undefined);

  if (!scenario && (!customNodes || customNodes.length === 0)) {
    return (
      <div className="h-[500px] bg-slate-50 rounded-lg border border-border flex items-center justify-center">
        <p className="text-slate-500 text-sm">Load a scenario to view the prerequisite fault graph.</p>
      </div>
    );
  }

  return (
    <div className="h-[380px] w-full rounded-lg border border-border overflow-hidden relative flex flex-col">
      {/* Legend strip above the canvas (non-overlapping) */}
      <div className="flex items-center gap-2 bg-slate-50 border-b border-border px-3 py-2">
        <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider mr-2">
          Status
        </span>
        {LEGEND_ITEMS.map((item) => (
          <span key={item.label} className={`text-xs px-2 py-0.5 rounded ${item.className}`}>
            {item.label}
          </span>
        ))}
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        panOnScroll
        fitView
        fitViewOptions={{ padding: 0.25 }}
      >
        <Controls position="bottom-left" />
        <Background variant={["dots"] as any} gap={12} size={1} />
        <MiniMap position="bottom-right" />
      </ReactFlow>

      {selectedNodeId && activeScenario && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-border shadow-lg">
          <h3 className="font-semibold text-slate-900 mb-1">
            {(activeScenario.nodes as any[]).find((n: any) => n.id === selectedNodeId)?.label ?? selectedNodeId}
          </h3>
          <p className="text-sm text-slate-700 mb-2">
            {(activeScenario.nodes as any[]).find((n: any) => n.id === selectedNodeId)?.conceptSummary}
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status</span>
            <span className={`text-xs px-2 py-0.5 rounded font-medium ${NODE_STYLE[(nodeStatuses[selectedNodeId] ?? "unverified") as NodeStatus].text}`}>
              {nodeStatuses[selectedNodeId] ?? "unverified"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
