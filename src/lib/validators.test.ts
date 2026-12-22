import { describe, it, expect } from "vitest";
import {
  validateDiagnoseRequest,
  validateScenario,
  validateDiagnosis,
  sanitizeText,
  MAX_ANSWER_CHARS,
} from "./validators";
import { SCENARIOS } from "@/data/scenarios";
import { BENCHMARK_CASES } from "@/data/benchmark";
import type { Diagnosis } from "./graph-schema";

describe("validateDiagnoseRequest", () => {
  it("accepts a valid payload with scenarioId and probeAnswers", () => {
    const result = validateDiagnoseRequest({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "The base case is wrong." },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.scenarioId).toBe("recursion-base-case");
      expect(result.data.probeAnswers["probe-1"]).toBe("The base case is wrong.");
    }
  });

  it("accepts optional customArtifact within bounds", () => {
    const result = validateDiagnoseRequest({
      scenarioId: "sql-join-fanout",
      probeAnswers: { "probe-1": "Cardinality issue." },
      customArtifact: "SELECT * FROM t",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing scenarioId", () => {
    const result = validateDiagnoseRequest({ probeAnswers: {} });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes("scenarioId"))).toBe(true);
    }
  });

  it("rejects missing probeAnswers", () => {
    const result = validateDiagnoseRequest({ scenarioId: "recursion-base-case" });
    expect(result.success).toBe(false);
  });

  it("rejects probe answer exceeding 4,000 chars", () => {
    const longAnswer = "a".repeat(MAX_ANSWER_CHARS + 1);
    const result = validateDiagnoseRequest({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": longAnswer },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes("probeAnswers"))).toBe(true);
    }
  });

  it("accepts probe answer exactly at 4,000 chars", () => {
    const answer = "a".repeat(MAX_ANSWER_CHARS);
    const result = validateDiagnoseRequest({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": answer },
    });
    expect(result.success).toBe(true);
  });

  it("accepts empty probe answer string (schema allows; UI blocks empty submission)", () => {
    const result = validateDiagnoseRequest({
      scenarioId: "recursion-base-case",
      probeAnswers: { "probe-1": "" },
    });
    expect(result.success).toBe(true);
  });

  it("rejects non-object probeAnswers", () => {
    const result = validateDiagnoseRequest({
      scenarioId: "recursion-base-case",
      probeAnswers: "not an object" as any,
    });
    expect(result.success).toBe(false);
  });

  it("rejects malformed types (scenarioId as number)", () => {
    const result = validateDiagnoseRequest({
      scenarioId: 12345 as any,
      probeAnswers: { "probe-1": "answer" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects completely undefined input", () => {
    const result = validateDiagnoseRequest(undefined);
    expect(result.success).toBe(false);
  });

  it("rejects null input", () => {
    const result = validateDiagnoseRequest(null);
    expect(result.success).toBe(false);
  });
});

describe("validateScenario", () => {
  it("accepts all seeded scenarios", () => {
    for (const scenario of SCENARIOS) {
      const result = validateScenario(scenario);
      expect(result.success).toBe(true);
    }
  });

  it("rejects a scenario missing required fields", () => {
    const result = validateScenario({ id: "x" });
    expect(result.success).toBe(false);
  });

  it("rejects a scenario with invalid status values", () => {
    const bad = { ...SCENARIOS[0], nodes: [{ ...SCENARIOS[0].nodes[0], status: "invalid" as any }] };
    const result = validateScenario(bad);
    expect(result.success).toBe(false);
  });
});

describe("validateDiagnosis", () => {
  const validDiagnosis: Diagnosis = {
    scenarioId: "recursion-base-case",
    reasoningTrace: "Trace looks fine.",
    rootFaultNodeId: "base-case-termination",
    nodeStatuses: { "base-case-termination": "fault" },
    confidence: 0.85,
    repairHint: "Fix the base case.",
    isFallback: true,
    fallbackReason: "No API key configured.",
    mode: "deterministic-fallback",
  };

  it("accepts a valid diagnosis", () => {
    const result = validateDiagnosis(validDiagnosis);
    expect(result.success).toBe(true);
  });

  it("rejects confidence out of range (> 1)", () => {
    const result = validateDiagnosis({ ...validDiagnosis, confidence: 1.5 });
    expect(result.success).toBe(false);
  });

  it("rejects confidence out of range (< 0)", () => {
    const result = validateDiagnosis({ ...validDiagnosis, confidence: -0.1 });
    expect(result.success).toBe(false);
  });

  it("accepts null rootFaultNodeId", () => {
    const result = validateDiagnosis({ ...validDiagnosis, rootFaultNodeId: null });
    expect(result.success).toBe(true);
  });
});

describe("sanitizeText", () => {
  it("strips control characters", () => {
    const dirty = "hello\u0000world\u001Ftest";
    expect(sanitizeText(dirty)).toBe("helloworldtest");
  });

  it("trims whitespace", () => {
    expect(sanitizeText("  spaced  ")).toBe("spaced");
  });

  it("bounds length to MAX_ANSWER_CHARS", () => {
    const long = "a".repeat(MAX_ANSWER_CHARS + 500);
    expect(sanitizeText(long).length).toBe(MAX_ANSWER_CHARS);
  });

  it("returns empty string for empty input", () => {
    expect(sanitizeText("")).toBe("");
  });
});
