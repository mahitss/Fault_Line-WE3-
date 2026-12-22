"use client";

import { useState, useCallback } from "react";
import { BENCHMARK_CASES } from "@/data/benchmark";

interface LiveCaseResult {
  status: "pending" | "match" | "mismatch" | null;
  latencyMs: number | null;
}

export function BenchmarkTab() {
  const [filterDomain, setFilterDomain] = useState<string>("All");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [liveResults, setLiveResults] = useState<Record<string, LiveCaseResult>>({});
  const [isRunning, setIsRunning] = useState(false);

  const domains = ["All", ...Array.from(new Set(BENCHMARK_CASES.map((c) => c.domain)))].sort();

  const total = BENCHMARK_CASES.length;
  const detected = BENCHMARK_CASES.filter((c) => c.expectedStatus === "detected").length;

  // Live metrics from running the benchmark
  const liveCompleted = Object.values(liveResults).filter((v) => v.status === "match" || v.status === "mismatch").length;
  const liveMatchCount = Object.values(liveResults).filter((v) => v.status === "match").length;
  const liveMatchRate = isRunning ? 0 : liveCompleted > 0 ? Math.round((liveMatchCount / liveCompleted) * 100) : 0;

  // Standard grader blind spots: cases where standard says correct but faultLine found a fault
  const standardBlindSpots = liveCompleted > 0
    ? BENCHMARK_CASES.filter(c => {
        const r = liveResults[c.id];
        return r && r.status === "mismatch" && c.standardGraderVerdict === "Correct";
      }).length
    : 0;

  // Average latency
  const latencies = Object.values(liveResults).filter((v) => v.latencyMs !== null).map((v) => v.latencyMs!);
  const avgLatency = latencies.length > 0 ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;

  const filteredCases = BENCHMARK_CASES.filter(
    (c) => filterDomain === "All" || c.domain === filterDomain
  );

  const runBenchmark = useCallback(async () => {
    setIsRunning(true);
    const newResults: Record<string, LiveCaseResult> = {};

    for (const c of BENCHMARK_CASES) {
      newResults[c.id] = { status: "pending", latencyMs: null };
      setLiveResults({ ...newResults });

      try {
        const startTime = Date.now();
        const res = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenarioId: c.id,
            probeAnswers: {
              "probe-1": "Sample probe answer for live verification.",
              "probe-2": "Second probe answer for cross-check.",
            },
          }),
        });

        if (!res.ok) {
          newResults[c.id] = { status: "mismatch", latencyMs: Date.now() - startTime };
        } else {
          const data = await res.json();
          const engineRoot = data.rootFaultNodeId;
          const expectedRoot = c.faultLineRootNode;
          newResults[c.id] = {
            status: engineRoot === expectedRoot ? "match" : "mismatch",
            latencyMs: Date.now() - startTime,
          };
        }
      } catch {
        newResults[c.id] = { status: "mismatch", latencyMs: null };
      }

      setLiveResults({ ...newResults });
    }

    setIsRunning(false);
  }, []);

  const handleFilter = (domain: string) => {
    setFilterDomain(domain);
    setExpandedRow(null);
  };

  const handleToggleRow = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const liveModeLabel = isRunning ? "Running…" : "deterministic-fallback";

  // Domain breakdown for filtered cases
  const domainStats = filteredCases.map((c) => {
    const live = liveResults[c.id];
    const match = live?.status === "match";
    const mismatch = live?.status === "mismatch";
    return {
      domain: c.domain,
      total: 1,
      match: match ? 1 : 0,
      mismatch: mismatch ? 1 : 0,
    };
  });

  // Aggregate domain stats
  const domainAgg = new Map<string, { total: number; match: number }>();
  for (const d of filteredCases) {
    const existing = domainAgg.get(d.domain) || { total: 0, match: 0 };
    existing.total += 1;
    if (liveResults[d.id]?.status === "match") existing.match += 1;
    domainAgg.set(d.domain, existing);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-border bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 tracking-tight text-lg">FaultLine</span>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mt-0.5">
              ConstructEd 2026
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="/"
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              ← Back to Diagnostic Studio
            </a>

            <div className="h-4 w-0.5 bg-slate-300 mx-1" />

            <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
              {liveModeLabel}
            </span>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Evaluation Benchmark</h1>
        <p className="text-slate-600 mb-8">
          6 seeded CS/Math misconceptions compared: Standard Right/Wrong Grader vs. FaultLine Root-Node Tracer.
        </p>

        {/* KPI Strip */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="faultline-card">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Cases</div>
            <div className="text-2xl font-bold text-slate-900">{total}</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">Root-Node Match Rate</div>
            <div className="text-2xl font-bold text-emerald-700">{isRunning ? "--" : liveMatchRate}%</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-crimson-700 uppercase tracking-wider mb-1">Standard Blind Spots</div>
            <div className="text-2xl font-bold text-crimson-700">{liveCompleted > 0 ? standardBlindSpots : "--"}</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Avg Latency</div>
            <div className="text-2xl font-bold text-slate-900">{isRunning ? "--" : avgLatency} ms</div>
          </div>
        </div>

        {/* Live Runner Controls */}
        <div className="faultline-card mb-6 overflow-hidden">
          <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Filter by Domain:</span>
              {domains.map((d) => (
                <button
                  key={d}
                  onClick={() => handleFilter(d)}
                  className={`text-xs px-3 py-1.5 rounded border ${
                    filterDomain === d
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-border hover:bg-slate-50"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={runBenchmark}
                disabled={isRunning}
                className={`flex-1 py-2.5 text-sm font-medium rounded ${
                  isRunning
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                } transition`}
              >
                {isRunning ? "Running Analysis…" : "Run All Against Engine"}
              </button>
              <span className={`text-xs font-medium ${isRunning ? "text-amber-700" : "text-slate-600"}`}>
                Mode: {liveModeLabel}
              </span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                liveCompleted > 0 ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
              }`}>
                Live Match: {liveCompleted > 0 ? liveMatchRate : "--"}%
              </span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="faultline-card overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-border">
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Domain</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Surface Symptom</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Standard Grader</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">FaultLine Root Node</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Why It Matters</th>
                <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Live</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCases.map((c) => {
                const isExpanded = expandedRow === c.id;
                const live = liveResults[c.id];

                return (
                  <>
                    <tr
                      key={`row-${c.id}`}
                      className="hover:bg-slate-50 transition group cursor-pointer"
                      onClick={() => handleToggleRow(c.id)}
                    >
                      <td className="px-4 py-3 text-sm text-slate-700">{c.domain}</td>
                      <td className="px-4 py-3 text-sm text-slate-700">{c.surfaceSymptom}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          c.standardGraderVerdict === "Correct"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.standardGraderVerdict === "Incorrect"
                              ? "bg-crimson-100 text-crimson-800"
                              : "bg-amber-100 text-amber-800"
                        }`}>
                          {c.standardGraderVerdict}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-700 font-mono">{c.faultLineRootNode}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{c.whyItMatters}</td>
                      <td className="px-4 py-3 text-sm">
                        {isRunning ? (
                          <span className="text-xs text-slate-400 italic">—</span>
                        ) : live?.status === "match" ? (
                          <span className="text-xs font-medium bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Match</span>
                        ) : live?.status === "mismatch" ? (
                          <span className="text-xs font-medium bg-crimson-100 text-crimson-800 px-2 py-0.5 rounded">Mismatch</span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`expand-${c.id}`}>
                        <td colSpan={6} className="px-4 py-4 bg-slate-50 border-t border-border">
                          <div className="flex flex-col gap-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900 mb-1">Student Code</h4>
                                <pre className="bg-slate-900 text-slate-300 text-[10px] rounded-lg p-3 overflow-x-auto font-mono max-h-40">
                                  {c.studentCode}
                                </pre>
                              </div>
                              <div className="w-1/3">
                                <h4 className="text-sm font-semibold text-slate-900 mb-1">Why Standard Grader Misses It</h4>
                                <p className="text-sm text-slate-600 leading-relaxed">{c.whyItMatters}</p>
                              </div>
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold text-slate-900 mb-1">Expected Root Node</h4>
                              <p className="text-sm font-mono text-slate-700 bg-white border border-border rounded p-2 inline-block">
                                {c.faultLineRootNode}
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Expected root-node match: {detected}/{total} cases detected by FaultLine Root-Node Tracer.
          Standard graders miss misconceptions that produce correct surface output but wrong mental models.
        </p>
      </div>
    </div>
  );
}
