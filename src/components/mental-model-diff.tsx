"use client";

import type { Scenario } from "@/lib/graph-schema";
import type { Diagnosis } from "@/lib/graph-schema";

interface MentalModelDiffProps {
  scenario: Scenario | null;
  diagnosis: Diagnosis | null;
  justification: string;
}

export function MentalModelDiff({ scenario, diagnosis, justification }: MentalModelDiffProps) {
  const rootFaultNodeId = diagnosis?.rootFaultNodeId;
  const nodeStatuses = diagnosis?.nodeStatuses ?? {};

  if (!diagnosis || !rootFaultNodeId) return null;

  const rootNode = scenario?.nodes.find((n) => n.id === rootFaultNodeId);
  if (!rootNode) return null;

  const downstreamNodes = scenario?.nodes.filter(
    (n) => n.id !== rootFaultNodeId && nodeStatuses[n.id] === "verified"
  ) ?? [];

  return (
    <section className="faultline-card mt-6 border-emerald-200 border-2 rounded-xl shadow-lg">
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="font-semibold text-emerald-800 text-sm">Repair Complete — Concept Verified</span>
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Diagnostic Reasoning Timeline</h3>

        {/* Before/After columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Before: Flawed Assumption */}
          <div className="bg-crimson-50 border border-crimson-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-crimson-500" />
              <span className="text-sm font-semibold text-crimson-800">Before: Flawed Assumption</span>
            </div>
            <p className="text-sm text-crimson-700 italic">{scenario?.description}</p>
          </div>

          {/* After: Verified Principle */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-sm font-semibold text-emerald-800">After: Verified Principle</span>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm text-emerald-700">{rootNode.conceptSummary}</p>
              {justification.trim() && (
                <div className="mt-2 pt-2 border-t border-emerald-200/50">
                  <p className="text-xs text-emerald-600 italic">&quot;{justification}&quot;</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Downstream nodes cleared */}
        {downstreamNodes?.length > 0 && (
          <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Downstream Nodes Cleared
            </h4>
            <div className="flex flex-wrap gap-2">
              {downstreamNodes?.map((node) => (
                <span
                  key={node.id}
                  className="text-xs bg-emerald-100 text-emerald-800 border border-emerald-200 rounded px-2 py-1"
                >
                  {node.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
