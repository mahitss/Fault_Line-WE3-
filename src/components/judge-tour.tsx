"use client";

import { useState } from "react";

interface JudgeTourProps {
  onClose: () => void;
}

const TOUR_STEPS = [
  {
    id: "scenario-probes",
    title: "Counterfactual Probes",
    description:
      "Select a scenario and answer the counterfactual probe questions. Each probe targets a specific prerequisite concept.",
    stepNumber: 1,
  },
  {
    id: "perturbation-sandbox",
    title: "Break It Live (Perturbation)",
    description:
      "Click on any counterfactual probe edge case input to see how surface-level changes break the student's mental model before running the diagnostic trace.",
    stepNumber: 2,
  },
  {
    id: "micro-repair",
    title: "Micro-Repair & Re-Verification",
    description:
      "Submit a focused repair with reasoning to flip the root fault node to verified and clear downstream affected nodes.",
    stepNumber: 3,
  },
  {
    id: "benchmark",
    title: "Evaluation Benchmark",
    description:
      "Navigate to the Evaluation Benchmark tab to run all 6 scenarios through FaultLine and compare against standard graders.",
    stepNumber: 4,
  },
];

export function JudgeTour({ onClose }: JudgeTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const step = TOUR_STEPS[stepIndex];
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-0 z-50 flex flex-col h-full max-w-md mx-4 md:max-w-lg lg:max-w-2xl xl:max-w-3xl">
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xl p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">FaultLine Judge Tour</h2>
              <p className="text-sm text-slate-600">30-second guided tour of the diagnostic studio</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
              aria-label="Close tour"
            >
              <span className="text-lg">✕</span>
            </button>
          </div>
          <div className="flex items-center gap-2 mb-6">
            {TOUR_STEPS.map((_, i) => {
              const stepClass = i < stepIndex ? "bg-emerald-500" : i === stepIndex ? "bg-slate-900" : "bg-slate-200";
              return (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${stepClass}`}
                />
              );
            })}
            <span className="ml-2 text-xs text-slate-500">{stepIndex + 1} / {TOUR_STEPS.length}</span>
          </div>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold">
                {step.stepNumber}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{step.description}</p>
              </div>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setStepIndex((prev) => Math.max(prev - 1, 0))}
                disabled={stepIndex === 0}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Back
              </button>
              <button
                onClick={() => setStepIndex((prev) => Math.min(prev + 1, TOUR_STEPS.length - 1))}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition"
              >
                {isLast ? "Finish Tour" : "Next"}
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
