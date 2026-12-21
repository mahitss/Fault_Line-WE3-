"use client";

import type { Scenario } from "@/lib/graph-schema";

interface ScenarioSelectorProps {
  scenarios: Scenario[];
  onSelect: (id: string) => void;
  onCustom: () => void;
}

export function ScenarioSelector({ scenarios, onSelect, onCustom }: ScenarioSelectorProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Pick a seeded misconception scenario to load its graph and probes:</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {scenarios.map((s) => (
          <button
            key={s.id}
            data-testid={`scenario-${s.id}`}
            onClick={() => onSelect(s.id)}
            className="p-4 border border-border rounded-xl text-left hover:bg-slate-50 hover:border-slate-300 transition group"
          >
            <div className="flex items-start gap-3">
              <span className="text-slate-400 text-xs mt-0.5">{s.domain}</span>
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">{s.title}</h3>
            <p className="text-xs text-slate-500">{s.description.slice(0, 90)}…</p>
            <div className="mt-3 flex items-center gap-1">
              <span className={`text-xs px-2 py-0.5 rounded ${
                s.difficulty === "beginner"
                  ? "bg-emerald-100 text-emerald-800"
                  : s.difficulty === "intermediate"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-crimson-100 text-crimson-800"
              }`}>
                {s.difficulty}
              </span>
            </div>
          </button>
        ))}
      </div>
      <button
        data-testid="scenario-custom"
        onClick={onCustom}
        className="w-full py-3 border border-dashed border-slate-300 rounded-lg text-sm text-slate-500 hover:border-slate-500 hover:text-slate-900 transition"
      >
        + Custom Input
      </button>
    </div>
  );
}
