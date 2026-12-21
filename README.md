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

---

## License

MIT — ConstructEd 2026 submission.
