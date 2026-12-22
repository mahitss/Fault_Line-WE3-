"use client";

import { useState } from "react";
import type { PerturbationCase, Scenario } from "@/lib/graph-schema";

interface PerturbationSimProps {
  scenario: Scenario | null;
}

export function PerturbationSim({ scenario }: PerturbationSimProps) {
  const cases = scenario?.perturbationCases ?? [];
  const [selectedCase, setSelectedCase] = useState<PerturbationCase | null>(null);

  const badgeClass = (status: string) => {
    switch (status) {
      case "holds":
        return "bg-emerald-50 text-emerald-800 border border-emerald-200";
      case "edge-case":
        return "bg-amber-50 text-amber-800 border border-amber-200";
      case "breaks":
        return "bg-crimson-50 text-crimson-800 border border-crimson-200";
      default:
        return "bg-slate-50 text-slate-600 border border-slate-200";
    }
  };

  if (!scenario || cases.length === 0) {
    return null;
  }

  return (
    <section className="faultline-card mt-6">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Interactive Perturbation Lab
      </h2>
      <p className="text-xs text-slate-600 mb-3">
        Click a perturbation to see what the student assumes vs. what actually happens.
      </p>
      <div className="space-y-2">
        {cases.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCase(c)}
            className={`w-full text-left px-3 py-2 rounded border text-sm transition ${
              selectedCase?.id === c.id
                ? "bg-slate-100 border-slate-400 text-slate-900 font-medium"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {selectedCase && (
        <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Student Assumption
              </p>
              <p className="text-sm text-slate-700 italic">{selectedCase.studentAssumption}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Actual Behavior
              </p>
              <p className="text-sm text-slate-700">{selectedCase.actualBehavior}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Classification:
            </span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded ${badgeClass(selectedCase.breaksInvariant)}`}>
              {selectedCase.breaksInvariant.charAt(0).toUpperCase() + selectedCase.breaksInvariant.slice(1)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
