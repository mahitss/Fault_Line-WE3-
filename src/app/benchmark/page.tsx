import { BENCHMARK_CASES } from "@/data/benchmark";

export default function BenchmarkPage() {
  const total = BENCHMARK_CASES.length;
  const detected = BENCHMARK_CASES.filter((c) => c.expectedStatus === "detected").length;
  const missed = total - detected;
  const matchRate = Math.round((detected / total) * 100);

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-border bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 tracking-tight">FaultLine</span>
            <span className="text-xs font-mono text-slate-500">v0.1.0</span>
          </div>
          <a
            href="/"
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            ← Back to Diagnostic Studio
          </a>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Evaluation Benchmark</h1>
        <p className="text-slate-600 mb-8">
          10 seeded CS/Math misconceptions compared: Standard Right/Wrong Grader vs. FaultLine Root-Node Tracer.
        </p>

        {/* KPI Strip */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="faultline-card">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Cases</div>
            <div className="text-2xl font-bold text-slate-900">{total}</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">Root-Node Match Rate</div>
            <div className="text-2xl font-bold text-emerald-700">{matchRate}%</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-crimson-700 uppercase tracking-wider mb-1">Standard Blind Spots</div>
            <div className="text-2xl font-bold text-crimson-700">{missed}</div>
          </div>
          <div className="faultline-card">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Evaluation Method</div>
            <div className="text-2xl font-bold text-slate-900">Root-Node Trace</div>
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
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {BENCHMARK_CASES.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition">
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
                </tr>
              ))}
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
