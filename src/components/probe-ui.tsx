"use client";

import type { Probe } from "@/lib/graph-schema";

interface ProbeUIProps {
  probes: Probe[];
  answers: Record<string, string>;
  onChange: (probeId: string, value: string) => void;
  sampleAnswers?: Record<string, string>;
  onSampleFill?: (answers: Record<string, string>) => void;
}

export function ProbeUI({
  probes,
  answers,
  onChange,
  sampleAnswers,
  onSampleFill,
}: ProbeUIProps) {
  const hasSamples = Boolean(sampleAnswers && Object.keys(sampleAnswers).length > 0);

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">
        Counterfactual Probes
      </h2>
      {hasSamples && onSampleFill && (
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={() => onSampleFill(sampleAnswers!)}
            className="flex-1 py-2.5 text-xs border border-border rounded bg-amber-50 text-amber-800 hover:bg-amber-100 transition font-medium"
          >
            💡 Try Sample Misconception
          </button>
        </div>
      )}
      <div className="space-y-4">
        {probes.map((probe) => (
          <div key={probe.id} className="faultline-card">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold text-slate-500 uppercase">{probe.id}</span>
              <span className={`text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600`}>
                Targets: {probe.targetNodeId}
              </span>
            </div>
            <p className="text-sm text-slate-700 mb-3 leading-relaxed">{probe.question}</p>
            <textarea
              value={answers[probe.id] ?? ""}
              onChange={(e) => onChange(probe.id, e.target.value)}
              placeholder="Explain why this perturbation holds or breaks…"
              rows={4}
              className="w-full text-sm bg-slate-50 border border-border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-slate-900/20 transition"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Max 4,000 characters • Server-side Zod validation enforced
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
