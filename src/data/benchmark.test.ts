import { describe, it, expect } from "vitest";
import { BENCHMARK_CASES } from "./benchmark";

describe("benchmark.ts invariants", () => {
  it("has exactly 10 cases", () => {
    expect(BENCHMARK_CASES).toHaveLength(10);
  });

  it("all cases have unique IDs", () => {
    const ids = BENCHMARK_CASES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all cases have non-empty domains", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.domain).toBeTruthy();
      expect(typeof c.domain).toBe("string");
    }
  });

  it("all cases have non-empty surface symptoms", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.surfaceSymptom).toBeTruthy();
      expect(typeof c.surfaceSymptom).toBe("string");
    }
  });

  it("all cases have valid standard grader verdicts", () => {
    const valid = new Set(["Correct", "Incorrect", "Partially Correct"]);
    for (const c of BENCHMARK_CASES) {
      expect(valid.has(c.standardGraderVerdict)).toBe(true);
    }
  });

  it("all cases have non-empty root node references", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.faultLineRootNode).toBeTruthy();
      expect(typeof c.faultLineRootNode).toBe("string");
    }
  });

  it("all cases have non-empty misconception categories", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.misconceptionCategory).toBeTruthy();
      expect(typeof c.misconceptionCategory).toBe("string");
    }
  });

  it("all cases have non-empty why-it-matters rationale", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.whyItMatters).toBeTruthy();
      expect(typeof c.whyItMatters).toBe("string");
    }
  });

  it("all cases have valid expectedStatus", () => {
    const valid = new Set(["detected", "missed_by_standard"]);
    for (const c of BENCHMARK_CASES) {
      expect(valid.has(c.expectedStatus)).toBe(true);
    }
  });

  it("all cases are marked as detected", () => {
    for (const c of BENCHMARK_CASES) {
      expect(c.expectedStatus).toBe("detected");
    }
  });

  it("covers multiple domains", () => {
    const domains = new Set(BENCHMARK_CASES.map((c) => c.domain));
    expect(domains.size).toBeGreaterThan(1);
  });
});
