import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runDiagnosis } from "./llm-client";
import { SCENARIOS } from "@/data/scenarios";

// Ensure no live LLM keys are set so the deterministic fallback is exercised.
const origGroq = process.env.GROQ_API_KEY;
const origGemini = process.env.GEMINI_API_KEY;
delete process.env.GROQ_API_KEY;
delete process.env.GEMINI_API_KEY;

describe("runDiagnosis (deterministic fallback)", () => {
  afterAll(() => {
    if (origGroq !== undefined) process.env.GROQ_API_KEY = origGroq;
    if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
  });

  it("identifies rootFaultNodeId for recursion-base-case", async () => {
    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: {
        "probe-1": "The base case only checks n === 1, so negative inputs recurse forever.",
        "probe-2": "One correct output does not prove termination for all inputs.",
      },
    });
    expect(result.isFallback).toBe(true);
    expect(result.rootFaultNodeId).toBe("base-case-termination");
    expect(result.reasoningTrace).toBeTruthy();
    expect(result.repairHint).toBeTruthy();
    expect(result.confidence).toBeGreaterThan(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  it("identifies rootFaultNodeId for sql-join-fanout", async () => {
    const result = await runDiagnosis({
      scenarioId: "sql-join-fanout",
      probeAnswers: {
        "probe-1": "Joining on item_id = customer_id multiplies rows because item_id is not unique.",
        "probe-2": "Primary keys must uniquely identify rows.",
      },
    });
    expect(result.isFallback).toBe(true);
    expect(result.rootFaultNodeId).toBe("cardinality-uniqueness");
    expect(result.reasoningTrace).toBeTruthy();
    expect(result.confidence).toBeGreaterThan(0);
  });

  it("identifies rootFaultNodeId for c-pointer-aliasing", async () => {
    const result = await runDiagnosis({
      scenarioId: "pointer-aliasing",
      probeAnswers: {
        "probe-1": "swap receives copies of x and y, so the originals are unchanged.",
        "probe-2": "Pass pointers and dereference them to mutate the caller's variables.",
      },
    });
    expect(result.isFallback).toBe(true);
    expect(result.rootFaultNodeId).toBe("pass-by-value");
    expect(result.reasoningTrace).toBeTruthy();
    expect(result.confidence).toBeGreaterThan(0);
  });

  it("never throws on weird Unicode / control characters", async () => {
    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: {
        "probe-1": "Answer with \u0000null\u001Bescape\u007F and emoji \u{1F600} and \u2028line separator",
        "probe-2": "Another weird \u0019string\u009D with control chars",
      },
    });
    expect(result.isFallback).toBe(true);
    expect(result.scenarioId).toBe("recursion-base-case");
    expect(typeof result.reasoningTrace).toBe("string");
  });

  it("returns graceful fallback for unknown scenarioId", async () => {
    const result = await runDiagnosis({
      scenarioId: "does-not-exist",
      probeAnswers: { "probe-1": "some answer" },
    });
    expect(result.isFallback).toBe(true);
    expect(result.rootFaultNodeId).toBeNull();
    expect(result.reasoningTrace).toBeTruthy();
  });

  it("returns graceful fallback for malformed input", async () => {
    const result = await runDiagnosis({} as any);
    expect(result.isFallback).toBe(true);
    expect(result.scenarioId).toBe("unknown");
    expect(result.confidence).toBe(0);
  });

  it("sets isFallback: true and includes fallbackReason", async () => {
    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "test" },
    });
    expect(result.isFallback).toBe(true);
    expect(result.fallbackReason).toBeTruthy();
    expect(result.fallbackReason).toContain("deterministic fallback");
  });
});

describe("runDiagnosis (live LLM resilience)", () => {
  const origGroq = process.env.GROQ_API_KEY;
  const origGemini = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    process.env.GROQ_API_KEY = "test-groq-key";
    process.env.GEMINI_API_KEY = undefined;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env.GROQ_API_KEY = origGroq;
    process.env.GEMINI_API_KEY = origGemini;
  });

  it("returns isFallback: false when live LLM returns valid JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          reasoningTrace: "Live LLM analyzed the probe answers and found the root cause.",
          rootFaultNodeId: "base-case-termination",
          nodeStatuses: { "base-case-termination": "fault" },
          confidence: 0.92,
          repairHint: "Fix the base case condition.",
        }),
    } as any);

    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "test answer" },
    });

    expect(result.isFallback).toBe(false);
    expect(result.mode).toBe("live");
    expect(result.rootFaultNodeId).toBe("base-case-termination");
    expect(result.confidence).toBeGreaterThan(0);
  });

  it("falls back when live LLM returns malformed JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "not valid json at all {{{",
    } as any);

    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "test answer" },
    });

    expect(result.isFallback).toBe(true);
    expect(result.mode).toBe("deterministic-fallback");
    expect(result.fallbackReason).toContain("deterministic fallback");
  });

  it("falls back when live LLM times out", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Request timed out"));

    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "test answer" },
    });

    expect(result.isFallback).toBe(true);
    expect(result.mode).toBe("deterministic-fallback");
    expect(result.fallbackReason).toContain("deterministic fallback");
  });

  it("falls back when live LLM returns HTTP 500", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
      text: async () => "Server error",
    } as any);

    const result = await runDiagnosis({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "test answer" },
    });

    expect(result.isFallback).toBe(true);
    expect(result.mode).toBe("deterministic-fallback");
    expect(result.fallbackReason).toContain("deterministic fallback");
  });
});

