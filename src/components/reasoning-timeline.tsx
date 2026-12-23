"use client";

import type { Scenario, Diagnosis } from "@/lib/graph-schema";

interface ReasoningTimelineProps {
  scenario: Scenario | null;
  diagnosis: Diagnosis | null;
}

export function ReasoningTimeline({ scenario, diagnosis }: ReasoningTimelineProps) {
  if (!diagnosis) return null;

  const steps = [
    {
      id: "artifact",
      label: "Artifact",
      status: "completed" as const,
      description: scenario?.artifactPrompt ?? "Custom artifact input",
    },
    {
      id: "probe",
      label: "Counterfactual Probes",
      status: "completed" as const,
      description: scenario ? `${scenario.probes.length} surgical questions probing the student's mental model.` : "Custom counterfactual probes",
    },
    {
      id: "reasoning",
      label: "Reasoning Gap",
      status: diagnosis.rootFaultNodeId ? "completed" : "pending",
      description: diagnosis.reasoningTrace,
    },
    {
      id: "root-node",
      label: "Root Fault Node",
      status: diagnosis.rootFaultNodeId ? "completed" : "pending",
      description: diagnosis.rootFaultNodeId ?? "Not identified",
    },
    {
      id: "verification",
      label: "Verification Status",
      status: diagnosis.rootFaultNodeId && diagnosis.nodeStatuses[diagnosis.rootFaultNodeId] === "verified" ? "completed" : "pending",
      description: diagnosis.nodeStatuses[diagnosis.rootFaultNodeId ?? ""] ?? "Unverified",
    },
  ];

  return (
    <section className="faultline-card mt-6">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Diagnostic Reasoning Timeline
      </h2>
      <div className="relative space-y-4">
        {/* Vertical line */}
        <div className="absolute left-3 top-4 bottom-4 w-0.5 bg-slate-200" />

        {steps.map((step, i) => {
          const isCompleted = step.status === "completed";
          const isLast = i === steps.length - 1;
          return (
            <div key={step.id} className="flex items-start gap-3 pl-8">
              {/* Connector line */}
              {!isLast && (
                <div className="absolute left-3 top-8 bottom-0 w-0.5 bg-slate-200" />
              )}
              {/* Step marker */}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                  isCompleted
                    ? "bg-emerald-500 text-white border border-emerald-400"
                    : "bg-slate-200 text-slate-400 border border-slate-300"
                }`}
              >
                {isCompleted ? "✓" : i + 1}
              </div>
              {/* Step content */}
              <div className="flex-1">
                <div className="flex items-baseline gap-2">
                  <span className={`text-sm font-semibold ${isCompleted ? "text-slate-900" : "text-slate-600"}`}>
                    {step.label}
                  </span>
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                    isCompleted
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}>
                    {isCompleted ? "Done" : "Pending"}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          )}
        )}
      </div>
    </section>
  );
}
