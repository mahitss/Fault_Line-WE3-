"use client";

export function Navbar({ mode }: { mode: "live" | "deterministic-fallback" }) {
  return (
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
            className="text-sm font-medium bg-slate-900 text-white px-3 py-1.5 rounded hover:bg-slate-800 transition"
          >
            Diagnostic Studio
          </a>
          <a
            href="/benchmark"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5"
          >
            Evaluation Benchmark
          </a>

          <div className="h-4 w-0.5 bg-slate-300 mx-1" />

          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium px-2 py-0.5 rounded ${
              mode === "live"
                ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                : "bg-amber-100 text-amber-800 border border-amber-200"
            }`}>
              {mode === "live" ? "Live AI" : "Deterministic Fallback"}
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
}
