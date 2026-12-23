"use client";

import { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { Navbar } from "@/components/navbar";
import { ScenarioSelector } from "@/components/scenario-selector";
import { ProbeUI } from "@/components/probe-ui";
import { MicroRepair } from "@/components/micro-repair";
import { PerturbationSim } from "@/components/perturbation-sim";
import { ReasoningTimeline } from "@/components/reasoning-timeline";
import { MentalModelDiff } from "@/components/mental-model-diff";
import { JudgeTour } from "@/components/judge-tour";
import { buildStudyCardMarkdown, buildStudyCardJson, sanitizeForExport } from "@/lib/study-card";

const GraphViewer = dynamic(
  () => import("@/components/graph-viewer").then((mod) => mod.GraphViewer),
  { ssr: false }
);
import type { Scenario, Diagnosis } from "@/lib/graph-schema";
import { SCENARIOS } from "@/data/scenarios";

const CUSTOM_PROBES = [
  {
    id: "custom-probe-1",
    question: "What is the root cause of this issue?",
    targetNodeId: "root-cause",
    expectedInsight: "Identify the fundamental problem behind the bug.",
  },
  {
    id: "custom-probe-2",
    question: "What prerequisite concept might be misunderstood?",
    targetNodeId: "missing-prerequisite",
    expectedInsight: "Identify the gap in prerequisite knowledge.",
  },
];

const STANDARD_GRADER_VERDICTS: Record<string, { surface: string; verdict: string }> = {
  "recursion-base-case": {
    surface: "sum(5) = 15 — correct happy-path output",
    verdict: "Passing (happy-path only)",
  },
  "sql-join-fanout": {
    surface: "Query runs without errors, returns rows",
    verdict: "Partially Correct (row count unnoticed)",
  },
  "pointer-aliasing": {
    surface: "Code compiles and runs",
    verdict: "Incorrect (no visible swap)",
  },
};

const STEPS = [
  { id: "inspect", label: "Inspect & Probe" },
  { id: "trace", label: "Fault Trace" },
  { id: "repair", label: "Micro-Repair" },
  { id: "verify", label: "Re-Verified" },
];

type StepId = (typeof STEPS)[number]["id"];

export default function DiagnosticStudio() {
  const [scenario, setScenario] = useState<Scenario | null>(SCENARIOS[0] ?? null);
  const [customMode, setCustomMode] = useState(false);
  const [probeAnswers, setProbeAnswers] = useState<Record<string, string>>({});
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const [isTracing, setIsTracing] = useState(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [repairOpen, setRepairOpen] = useState(false);
  const [repairSelected, setRepairSelected] = useState<number | null>(null);
  const [repairJustification, setRepairJustification] = useState("");
  const [studyCardCopied, setStudyCardCopied] = useState(false);
  const [judgeTourOpen, setJudgeTourOpen] = useState(false);
  const [customNodes, setCustomNodes] = useState<any[]>([]);
  const [customEdges, setCustomEdges] = useState<any[]>([]);
  const [diagnosisLatencyMs, setDiagnosisLatencyMs] = useState<number | null>(null);

  // Load persisted scenario state on mount (SSR-safe).
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      // URL query param takes precedence for deep-linking
      const urlParams = new URLSearchParams(window.location.search);
      const urlScenario = urlParams.get("scenario");
      if (urlScenario) {
        const found = SCENARIOS.find((s) => s.id === urlScenario);
        if (found) {
          setScenario(found);
          setCustomMode(false);
          setDiagnosis(null);
          setProbeAnswers({});
          setTraceError(null);
          setRepairOpen(false);
          setRepairSelected(null);
          setRepairJustification("");
          setStudyCardCopied(false);
          setCustomNodes([]);
          setCustomEdges([]);
          try {
            localStorage.setItem("faultline:scenario", JSON.stringify(urlScenario));
          } catch {
            // Ignore localStorage errors.
          }
          return;
        }
      }
      const raw = localStorage.getItem("faultline:scenario");
      if (raw) {
        const id = JSON.parse(raw);
        const found = SCENARIOS.find((s) => s.id === id);
        if (found) setScenario(found);
      }
      const rawAnswers = localStorage.getItem("faultline:answers");
      if (rawAnswers) setProbeAnswers(JSON.parse(rawAnswers));
    } catch {
      // Ignore localStorage parse errors.
    }
  }, []);

  const handleSelectScenario = useCallback((id: string) => {
    setCustomMode(false);
    const found = SCENARIOS.find((s) => s.id === id);
    if (found) {
      setScenario(found);
      setDiagnosis(null);
      setProbeAnswers({});
      setTraceError(null);
      setRepairOpen(false);
      setRepairSelected(null);
      setRepairJustification("");
      setStudyCardCopied(false);
      setCustomNodes([]);
      setCustomEdges([]);
      try {
        localStorage.setItem("faultline:scenario", JSON.stringify(id));
        // Update URL for deep-linking (no reload)
        window.history.replaceState({}, "", `?scenario=${id}`);
      } catch {
        // Ignore localStorage errors.
      }
    }
  }, []);

  const handleCustomMode = useCallback(() => {
    setCustomMode(true);
    setScenario(null);
    setDiagnosis(null);
    setProbeAnswers({});
    setTraceError(null);
    setRepairOpen(false);
    setRepairSelected(null);
    setRepairJustification("");
    setStudyCardCopied(false);
    setCustomNodes([]);
    setCustomEdges([]);
    try {
      window.history.replaceState({}, "", "?scenario=custom");
    } catch {
      // Ignore.
    }
  }, []);

  const handleOpenJudgeTour = useCallback(() => {
    setJudgeTourOpen(true);
  }, []);

  const handleResetProgress = useCallback(() => {
    setDiagnosis(null);
    setTraceError(null);
    setRepairOpen(false);
    setProbeAnswers({});
    setRepairSelected(null);
    setRepairJustification("");
    setStudyCardCopied(false);
    setCustomNodes([]);
    setCustomEdges([]);
    try {
      localStorage.removeItem("faultline:answers");
      localStorage.removeItem("faultline:scenario");
    } catch {
      // Ignore localStorage errors.
    }
  }, []);

  const handleAnswerChange = useCallback((probeId: string, value: string) => {
    setProbeAnswers((prev) => {
      const next = { ...prev, [probeId]: value };
      try {
        localStorage.setItem("faultline:answers", JSON.stringify(next));
      } catch {
        // Ignore localStorage errors.
      }
      return next;
    });
  }, []);

  const handleSampleFill = useCallback(
    (sampleAnswers: Record<string, string>) => {
      setProbeAnswers(sampleAnswers);
      try {
        localStorage.setItem("faultline:answers", JSON.stringify(sampleAnswers));
      } catch {
        // Ignore.
      }
    },
    []
  );

  const runTrace = useCallback(async () => {
    if (!scenario && !customMode) return;
    setIsTracing(true);
    setTraceError(null);
    setStudyCardCopied(false);
    setCustomNodes([]);
    setCustomEdges([]);

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: scenario?.id ?? "custom",
          probeAnswers,
          customArtifact: customMode ? Object.values(probeAnswers).join(" ") : undefined,
        }),
      });

      if (!res.ok) {
        setTraceError(`Server returned ${res.status}`);
        setIsTracing(false);
        return;
      }

      const data = await res.json();
      setDiagnosis({
        scenarioId: data.scenarioId ?? scenario?.id ?? "custom",
        reasoningTrace: data.reasoningTrace,
        rootFaultNodeId: data.rootFaultNodeId,
        nodeStatuses: data.nodeStatuses,
        confidence: data.confidence,
        repairHint: data.repairHint,
        isFallback: data.isFallback,
        fallbackReason: data.fallbackReason,
        mode: data.mode,
        latencyMs: data.latencyMs,
      });

      // Set custom graph nodes/edges if synthesized.
      if (data.customNodes) {
        setCustomNodes(data.customNodes);
      }
      if (data.customEdges) {
        setCustomEdges(data.customEdges);
      }

      // Store latency from response.
      setDiagnosisLatencyMs(data.latencyMs);

      // Offer repair if a root fault was found.
      if (data.rootFaultNodeId) {
        setRepairOpen(true);
      }

      setIsTracing(false);
    } catch {
      setTraceError("Unable to reach the diagnostic engine.");
      setIsTracing(false);
    }
  }, [scenario, customMode, probeAnswers]);

  const handleRepairAnswer = useCallback((selectedIndex: number | null) => {
    setRepairSelected(selectedIndex);
  }, []);

  const handleRepairJustificationChange = useCallback((value: string) => {
    setRepairJustification(value);
  }, []);

  const handleSubmitRepair = useCallback(async () => {
    if (!scenario || repairSelected === null) return;

    const isCorrect = repairSelected === scenario.microRepair.correctOptionIndex;

    if (isCorrect) {
      const nextStatuses: Record<string, string> = {};
      scenario.nodes.forEach((node) => {
        if (node.id === diagnosis?.rootFaultNodeId) {
          nextStatuses[node.id] = "verified";
        } else if ((diagnosis?.nodeStatuses[node.id] ?? "") === "downstream_affected") {
          nextStatuses[node.id] = "verified";
        } else {
          nextStatuses[node.id] = diagnosis?.nodeStatuses[node.id] ?? "unverified";
        }
      });

      setDiagnosis((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          nodeStatuses: nextStatuses as Record<string, "unverified" | "verified" | "fault" | "downstream_affected">,
          repairHint: "Repair accepted — root prerequisite verified.",
        };
      });
      setRepairOpen(false);
      setRepairSelected(null);
      setRepairJustification("");

      try {
        localStorage.removeItem("faultline:answers");
      } catch {
        // Ignore.
      }
    } else {
      setDiagnosis((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          repairHint: "Not quite — review the concept summary and try again.",
        };
      });
    }
  }, [scenario, repairSelected, diagnosis]);

  const handleCopyStudyCard = useCallback(() => {
    if (!scenario || !diagnosis) return;
    const md = buildStudyCardMarkdown(scenario, diagnosis, probeAnswers);
    navigator.clipboard
      .writeText(sanitizeForExport(md))
      .then(() => {
        setStudyCardCopied(true);
        setTimeout(() => setStudyCardCopied(false), 2000);
      })
      .catch(() => {
        // Clipboard access denied — silent fail.
      });
  }, [scenario, diagnosis, probeAnswers]);

  const handleDownloadStudyCardJson = useCallback(() => {
    if (!scenario || !diagnosis) return;
    const json = buildStudyCardJson(scenario, diagnosis, probeAnswers);
    const blob = new Blob([sanitizeForExport(json)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `faultline-study-card-${scenario.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [scenario, diagnosis, probeAnswers]);

  const standardVerdict = scenario
    ? STANDARD_GRADER_VERDICTS[scenario.id]
    : { surface: "N/A", verdict: "N/A" };

  // Determine stepper state based on real app state.
  const currentStep: StepId = (() => {
    if (!scenario && !customMode) return "inspect";
    if (!diagnosis) return "inspect";
    if (repairOpen) return "repair";
    if (diagnosis.rootFaultNodeId && diagnosis.nodeStatuses[diagnosis.rootFaultNodeId] === "verified") return "verify";
    return "trace";
  })();

  const stepIndex = STEPS.findIndex((s) => s.id === currentStep);

  // Session mastery strip from localStorage.
  const [mastery, setMastery] = useState<{ scenariosDiagnosed: number; faultsRepaired: number; masteryRate: number }>({
    scenariosDiagnosed: 0,
    faultsRepaired: 0,
    masteryRate: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("faultline:mastery");
      if (raw) {
        const parsed = JSON.parse(raw);
        setMastery(parsed);
      }
    } catch {
      // Ignore.
    }
  }, []);

  const saveMastery = useCallback((m: typeof mastery) => {
    try {
      localStorage.setItem("faultline:mastery", JSON.stringify(m));
    } catch {
      // Ignore.
    }
    setMastery(m);
  }, []);

  // Update mastery when diagnosis is made or repair completed.
  useEffect(() => {
    if (!scenario || !diagnosis) return;
    const raw = localStorage.getItem("faultline:mastery");
    let current: typeof mastery = { scenariosDiagnosed: 0, faultsRepaired: 0, masteryRate: 0 };
    try {
      current = JSON.parse(raw || "{}") || current;
    } catch {
      // Ignore.
    }
    const alreadyDiagnosed = current.scenariosDiagnosed > 0;
    const next = { ...current };
    if (!alreadyDiagnosed) {
      next.scenariosDiagnosed += 1;
    }
    // Check if this diagnosis resulted in a verified root fault (repair completed).
    if (
      diagnosis.rootFaultNodeId &&
      diagnosis.nodeStatuses[diagnosis.rootFaultNodeId] === "verified"
    ) {
      if (!current.faultsRepaired || !current.scenariosDiagnosed) {
        next.faultsRepaired += 1;
      }
    }
    next.masteryRate = Math.round((next.faultsRepaired / Math.max(next.scenariosDiagnosed, 1)) * 100);
    saveMastery(next);
  }, [diagnosis, scenario, saveMastery]);

  // Escape key handler: close Micro-Repair dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (repairOpen) setRepairOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [repairOpen]);

  if (!scenario && !customMode) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar mode="deterministic-fallback" />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="faultline-card text-center max-w-md">
            <h1 className="text-2xl font-semibold text-slate-900 mb-2">FaultLine</h1>
            <p className="text-slate-600 mb-6">Select a scenario to begin the diagnostic studio.</p>
            <ScenarioSelector scenarios={SCENARIOS} onSelect={handleSelectScenario} onCustom={handleCustomMode} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar mode={(diagnosis?.mode ?? "deterministic-fallback") as "live" | "deterministic-fallback"} />

      {/* Guided Stepper */}
      <div className="px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-8">
            {STEPS.map((step, i) => {
              const isCompleted = i < stepIndex;
              const isActive = i === stepIndex;
              return (
                <div key={step.id} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition ${isCompleted ? "bg-emerald-500 text-white" : isActive ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-400"}`}>
                    {isCompleted ? "✓" : i + 1}
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`w-8 h-0.5 ${isCompleted ? "bg-emerald-300" : "bg-slate-300"}`} />
                  )}
                  <span className={`text-sm font-medium ${isActive ? "text-slate-900" : isCompleted ? "text-emerald-600" : "text-slate-500"}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
          <span className="text-xs text-slate-500">Step {stepIndex + 1} of {STEPS.length}</span>
        </div>
      </div>

      <div className="flex-1 p-4 md:p-6 lg:p-8">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{scenario ? scenario.title : "Custom Input"}</h1>
            <p className="text-slate-600 text-sm">{scenario ? scenario.domain : "Bring your own code snippet."}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex gap-2 flex-wrap">
              {SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  data-testid={`scenario-${s.id}`}
                  onClick={() => handleSelectScenario(s.id)}
                  className={`px-3 py-2 text-xs border border-border rounded hover:bg-slate-100 truncate max-w-[200px] ${scenario?.id === s.id ? "bg-slate-100 border-slate-400 text-slate-900 font-medium" : "text-slate-600"}`}
                  title={s.title}
                >
                  {s.title}
                </button>
              ))}
              {customMode ? (
                <button
                  onClick={() => handleSelectScenario(SCENARIOS[0].id)}
                  className="px-3 py-2 text-xs bg-slate-900 text-white rounded hover:bg-slate-800"
                >
                  Back to Seeded
                </button>
              ) : (
                <button
                  data-testid="scenario-custom"
                  onClick={handleCustomMode}
                  className="px-3 py-2 text-xs border border-border rounded hover:bg-slate-100"
                >
                  Custom Input
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenJudgeTour}
                className="px-3 py-2 text-xs border border-border rounded bg-slate-900 text-white hover:bg-slate-800 text-xs"
              >
                Judge Tour (30s)
              </button>
              <button
                onClick={handleResetProgress}
                className="px-3 py-2 text-xs border border-border rounded text-crimson-700 hover:bg-crimson-50 hover:text-crimson-900 transition"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </header>

        {/* Session Mastery Strip */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Scenarios Diagnosed</div>
            <div className="text-2xl font-bold text-slate-900">{mastery.scenariosDiagnosed}</div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Faults Repaired</div>
            <div className="text-2xl font-bold text-slate-900">{mastery.faultsRepaired}</div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Mastery Rate</div>
            <div className="text-2xl font-bold text-emerald-700">{mastery.masteryRate}%</div>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Session Status</div>
            <div className="text-2xl font-bold text-slate-900">
              {diagnosis && diagnosis.rootFaultNodeId && diagnosis.nodeStatuses[diagnosis.rootFaultNodeId] === "verified"
                ? "Mastered"
                : "In Progress"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Panel: Artifact + Probes */}
          <div className="lg:col-span-5 space-y-6">
            <section className="faultline-card">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">Working Artifact</h2>
              <div className="relative">
                <pre className="bg-slate-900 text-slate-300 text-xs rounded-lg p-4 overflow-x-auto font-mono">
                  {scenario ? scenario.artifactCode : "// Paste your code here..."}
                </pre>
              </div>
              {scenario && (
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{scenario.description}</p>
              )}
              {customMode && (
                <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg">
                  <p className="text-xs font-semibold text-amber-800 mb-1">Custom Input Mode</p>
                  <p className="text-xs text-amber-700">No seeded graph loaded — a prerequisite graph will be synthesized from your code text after you run the fault trace.</p>
                </div>
              )}
            </section>

            <ProbeUI
              probes={scenario ? scenario.probes : CUSTOM_PROBES}
              answers={probeAnswers}
              onChange={handleAnswerChange}
              sampleAnswers={scenario?.sampleAnswers}
              onSampleFill={handleSampleFill}
            />

            <PerturbationSim scenario={scenario} />

            <div className="flex gap-3">
              <button
                onClick={runTrace}
                disabled={
                  isTracing ||
                  (!scenario && !customMode) ||
                  Object.values(probeAnswers).some((a) => !a.trim())
                }
                className="flex-1 bg-slate-900 text-white px-6 py-3 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-800 transition"
              >
                {isTracing ? "Tracing Fault..." : "Run Fault Trace"}
              </button>
              <button
                onClick={() => {
                  setDiagnosis(null);
                  setTraceError(null);
                  setRepairOpen(false);
                  setProbeAnswers({});
                  setStudyCardCopied(false);
                  setCustomNodes([]);
                  setCustomEdges([]);
                }}
                className="px-4 py-3 border border-border rounded-lg text-sm hover:bg-slate-100"
              >
                Reset
              </button>
            </div>

            {traceError && (
              <div className="p-3 bg-crimson-50 border border-crimson-100 text-crimson-800 text-sm rounded-lg">
                {traceError}
              </div>
            )}

            {/* Standard Grader vs FaultLine Contrast Strip */}
            {diagnosis && (
              <section className="faultline-card mt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Grader Comparison
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <h3 className="text-xs font-semibold text-slate-500 mb-2">Standard Right/Wrong Grader</h3>
                    <p className="text-sm text-slate-700 mb-1">{standardVerdict.surface}</p>
                    <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded">
                      {standardVerdict.verdict}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-3 italic">
                      Evaluates surface output only — misses the broken prerequisite.
                    </p>
                  </div>
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <h3 className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1">
                      <span>⚡</span> FaultLine Root-Cause Trace
                    </h3>
                    <p className="text-sm text-emerald-800 mb-1">
                      Root fault:{" "}
                      {diagnosis.rootFaultNodeId ? (
                        <span className="font-mono text-emerald-900">{diagnosis.rootFaultNodeId}</span>
                      ) : (
                        <span className="text-slate-500">none identified</span>
                      )}
                    </p>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${diagnosis.isFallback ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                      {diagnosis.isFallback ? "Deterministic Fallback" : "Live AI Mode"}
                    </span>
                    {diagnosis.latencyMs !== undefined && (
                      <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded border border-slate-200">
                        {diagnosis.latencyMs} ms
                      </span>
                    )}
                    <p className="text-[10px] text-emerald-700 mt-2 italic">
                      Traces counterfactual probes against the prerequisite graph — even when surface output looks correct.
                    </p>
                  </div>
                </div>
                <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-xs font-semibold text-slate-600 mb-1">Repair Takeaway</p>
                  <p className="text-sm text-slate-700">{diagnosis.repairHint}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={handleCopyStudyCard}
                    disabled={!scenario || !diagnosis}
                    className="flex-1 py-2.5 text-xs border border-border rounded bg-slate-900 text-white hover:bg-slate-800 transition disabled:opacity-50"
                  >
                    {studyCardCopied ? "Copied!" : "Copy Study Card (MD)"}
                  </button>
                  <button
                    onClick={handleDownloadStudyCardJson}
                    disabled={!scenario || !diagnosis}
                    className="flex-1 py-2.5 text-xs border border-border rounded bg-white text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                  >
                    Download JSON
                  </button>
                  <button
                    onClick={() => window.print()}
                    disabled={!scenario || !diagnosis}
                    className="flex-1 py-2.5 text-xs border border-border rounded bg-slate-900 text-white hover:bg-slate-800 transition disabled:opacity-50"
                  >
                    Print / Save PDF
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Right Panel: Fault Graph */}
          <div className="lg:col-span-7">
            <section className="faultline-card">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
                Prerequisite Fault Graph
              </h2>
              <GraphViewer
                scenario={scenario ?? undefined}
                nodeStatuses={diagnosis?.nodeStatuses ?? {}}
                customNodes={customNodes.length > 0 ? customNodes : undefined}
                customEdges={customEdges.length > 0 ? customEdges : undefined}
              />
              <ReasoningTimeline
                scenario={scenario}
                diagnosis={diagnosis}
              />
            </section>
          </div>
        </div>

        {/* Micro-Repair Drawer */}
        {repairOpen && scenario && diagnosis && (
          <MicroRepair
            scenario={scenario}
            selectedIndex={repairSelected}
            justification={repairJustification}
            onAnswerChange={handleRepairAnswer}
            onJustificationChange={handleRepairJustificationChange}
            onSubmit={handleSubmitRepair}
            onClose={() => setRepairOpen(false)}
          />
        )}
        {/* Mental Model Diff */}
        {diagnosis && diagnosis.rootFaultNodeId && (
          <MentalModelDiff
            scenario={scenario}
            diagnosis={diagnosis}
            justification={repairJustification}
          />
        )}
      </div>
    </div>
  );
}
