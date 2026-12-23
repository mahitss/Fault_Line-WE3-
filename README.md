# FaultLine — ConstructEd 2026

**Prerequisite Fault-Graph Diagnostic Engine for CS/Math Misconceptions**

FaultLine helps instructors and students identify the *root prerequisite concept* behind a wrong answer — not just whether the answer is right or wrong. Built as a ConstructEd 2026 submission.

---

## Problem Statement

Standard auto-graders mark student answers as "correct" or "incorrect" based on surface output. A student can get the right answer for the wrong reason (e.g., `sum(5) = 15` with a broken base case), and the grader never knows. FaultLine surfaces the underlying misconception by tracing counterfactual probe answers against a prerequisite concept graph.

---

## Architecture (text)

```
┌─────────────────────────────────────────────────────────────┐
│                    FaultLine UI (Next.js App Router)        │
│  ┌──────────────┐  ┌─────────────────────────────────────┐ │
│  │ Scenario     │  │ Prerequisite Fault Graph (@xyflow)  │ │
│  │ Selector     │  │  • Verified (emerald)               │ │
│  │  • 3 seeded  │  │  • Root Fault Line (crimson)        │ │
│  │  • Custom    │  │  • Downstream Affected (amber)      │ │
│  └──────────────┘  │  • Unverified (slate)               │ │
│                    └─────────────────────────────────────┘ │
│  ┌──────────────┐  ┌─────────────────────────────────────┐ │
│  │ Counterfactual│  │ Micro-Repair Sandbox                │ │
│  │ Probes (2/scenario) │  • Targeted MCQ + reasoning    │ │
│  └──────────────┘  │  • Re-verifies after fix            │ │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│                    API Routes (Next.js Serverless)          │
│  GET  /api/health    → { status, mode, version, timestamp } │
│  POST /api/diagnose  → Zod-validated → LLM or deterministic │
└─────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────┐
│              Live AI (Groq/Gemini)  OR  Deterministic       │
│              Fallback (keyword + structural heuristics)      │
└─────────────────────────────────────────────────────────────┘
```

---

## Seeded Scenarios (click-to-load)

| # | Title | Domain | Root Misconception |
|---|-------|--------|-------------------|
| 1 | Recursion Base Case Illusion | CS / DSA | Broken base-case termination |
| 2 | SQL JOIN Fan-Out Bug | DBMS | Non-unique join key cardinality |
| 3 | C Pointer Aliasing Trap | Systems / Memory | Pass-by-value vs pointer dereference |

---

## Evaluation Benchmark

10 seeded CS/Math misconception cases comparing Standard Right/Wrong Grader vs. FaultLine Root-Node Tracer, with expected root-node match rate and "why it matters" rationale.

---

## Local Setup

```bash
# 1. Clone / open the Fault line folder
cd "C:\Users\pc\OneDrive\Desktop\Fault line"

# 2. Install dependencies
pnpm install

# 3. (Optional) Configure live LLM mode
cp .env.example .env.local
# Add GROQ_API_KEY or GEMINI_API_KEY if desired.
# Without keys, FaultLine runs in transparent deterministic-fallback mode.

# 4. Run dev server
pnpm dev

# 5. Open http://localhost:3000
```

### Production Build

```bash
pnpm build
pnpm start
```

---

## Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `GROQ_API_KEY` | Optional | Live LLM diagnosis via Groq |
| `GEMINI_API_KEY` | Optional | Live LLM diagnosis via Gemini |

If neither key is set, FaultLine automatically uses the deterministic fallback engine and discloses this in the UI. No `NEXT_PUBLIC_*` secrets are used.

---

## Judge-Impact Upgrades (M002.1)

### 1-Click Judge Sample Mode
Every seeded scenario includes pre-filled "sample misconception" probe answers. Click **💡 Try Sample Misconception** inside the Diagnostic Studio to load a realistic flawed student response and run the full FaultLine flow in one click — no typing required.

### Standard Grader vs. FaultLine Contrast Strip
After running a fault trace, a two-column comparison shows exactly what a standard right/wrong grader misses (surface output only) versus what FaultLine isolates (the root prerequisite node ID + confidence + mode disclosure).

### Diagnostic Study Card Export
Click **Copy Study Card (MD)** or **Download JSON** after a diagnosis to export a portable study card containing the root misconception, counterfactual probes and responses, node statuses, repair hint, and grading-mode disclosure.

### Enhanced React Flow Visuals
Edges connected to fault or downstream-affected nodes render with animated dashed crimson/amber strokes so fault propagation jumps off the screen. A compact color legend sits directly on the graph container.

### Live Benchmark Runner
The Evaluation Benchmark page now includes:
- **Domain filter pills** to narrow cases by CS/Math domain.
- **Expandable row drill-down** showing full misconception rationale and expected root node.
- **"Run All Against Engine"** button that executes all 10 cases through the live diagnostic API and updates match-rate KPI dynamically.

### Interactive Perturbation Sandbox (M004.1)
Clickable "Break It Live" probes for each seeded scenario let judges click an edge-case input (e.g., `sum(-3)` for recursion, `1:N Multiple Line Items` for SQL) and immediately see the student's assumption vs. actual behavior with a classification badge (Holds / Edge Case / Breaks Invariant). Pure deterministic data — zero code execution.

### API Latency Telemetry
Every `POST /api/diagnose` response includes `latencyMs` (server-side processing time), and the Diagnostic Studio displays a mode + latency chip (e.g., `Deterministic Fallback · 12 ms`).

### Keyboard Accessibility & Focus Polish
- **Escape key** closes the Micro-Repair dialog and React Flow node inspector panel.
- All interactive controls have `aria-label`s and `focus-visible:outline` / `focus-visible:ring-2` styles for keyboard navigation.

### Mental Model Diff Card (M006.1)
After running a fault trace and completing the Micro-Repair, a Mental Model Diff card appears showing the student's flawed assumption vs. the verified prerequisite concept, plus any downstream nodes cleared by the repair. This makes the student's mental model shift visible to judges.

### Print-Ready Diagnostic Report (M006.1)
Click **Print / PDF** next to the Study Card Export buttons to print a crisp, academic-grade diagnostic report. The print view strips away UI chrome and presents a clean, single-page summary of the scenario, diagnosis, probe responses, fault graph status, and repair reasoning — ready for ConstructEd judges or academic submission.

### 30-Second Judge Quick-Tour (M006.1)
Click the **Judge Tour (30s)** button in the Diagnostic Studio header for a guided walkthrough of the four core FaultLine workflows: Scenario Selection & Probes, Break It Live Perturbation, Micro-Repair & Re-Verification, and the Evaluation Benchmark. Dismissible and resettable via localStorage.

---

## Transparent AI / Fallback Disclosure

- **Live AI mode**: When `GROQ_API_KEY` or `GEMINI_API_KEY` is set, diagnosis calls the LLM requesting strict JSON matching the Zod schema. `isFallback: false` is returned.
- **Deterministic fallback**: When no key is configured, or the LLM call fails/times out/returns invalid JSON, FaultLine gracefully falls back to a transparent keyword + structural heuristic engine. `isFallback: true` and `fallbackReason` are always disclosed in the UI.
- Never crashes, never leaks stack traces or API keys.

---

## Tech Stack (₹0)

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Graph | @xyflow/react |
| Validation | Zod |
| Icons | lucide-react |
| Deployment | Vercel Hobby (free) |

---

## Scripts

| Script | Purpose |
|--------|---------|
| `pnpm dev` | Start dev server |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run Vitest unit tests |
| `npx playwright test` | Run Playwright E2E tests |

---

## License

MIT — ConstructEd 2026 submission.
