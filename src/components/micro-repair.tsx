"use client";

import { useEffect } from "react";
import type { Scenario } from "@/lib/graph-schema";

interface MicroRepairProps {
  scenario: Scenario;
  selectedIndex: number | null;
  justification: string;
  onAnswerChange: (index: number | null) => void;
  onJustificationChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function MicroRepair({ scenario, selectedIndex, justification, onAnswerChange, onJustificationChange, onSubmit, onClose }: MicroRepairProps) {
  const { question, options, reasoningPrompt, correctOptionIndex } = scenario.microRepair;
  const hasJustification = justification.trim().length >= 15;
  const isCorrect = selectedIndex === correctOptionIndex;
  const canSubmit = selectedIndex !== null && hasJustification;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm z-0 pointer-events-none onClick={onClose}" />

      <div className="relative z-10 bg-white w-full max-w-md rounded-xl shadow-2xl border border-border flex flex-col pointer-events-auto">
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-sm font-semibold text-slate-900">Micro-Repair Sandbox</span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">Repair the Root Fault</h3>
          <p className="text-sm text-slate-600">Targets the red root prerequisite node only. Fix the concept, verify the graph.</p>
        </div>

        <div className="p-5">
          <p className="text-sm font-medium text-slate-700 mb-4">{question}</p>

          <div className="space-y-3">
            {options.map((opt, i) => (
              <button
                key={i}
                onClick={() => onAnswerChange(i)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm transition ${selectedIndex === i ? "bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Justification gate */}
          <div className="mt-5">
            <p className="text-sm font-medium text-slate-700 mb-2">Explain why this fix works:</p>
            <textarea
              value={justification}
              onChange={(e) => onJustificationChange(e.target.value)}
              placeholder="Write a brief explanation of why this fix addresses the root fault…"
              rows={3}
              className="w-full text-sm bg-slate-50 border border-border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-slate-900/20 transition"
              minLength={15}
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Minimum 15 characters required — don’t just guess, explain the concept.
            </p>
          </div>

          {selectedIndex !== null && (
            <div className="mt-4 p-3 bg-slate-50 rounded-lg text-sm text-slate-600 leading-relaxed">
              {reasoningPrompt}
            </div>
          )}
        </div>

        <div className="p-5 border-t border-border flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!canSubmit}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition ${canSubmit ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-slate-200 text-slate-400 cursor-not-allowed"}`}
          >
            Submit Repair
          </button>
        </div>
      </div>
    </div>
  );
}
