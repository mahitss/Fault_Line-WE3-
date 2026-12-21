import type { Scenario } from "@/lib/graph-schema";

/**
 * 10-Case Evaluation Benchmark — CS/Math student misconceptions.
 * Compares Standard Right/Wrong LLM Grader vs. FaultLine Root-Node Tracer.
 */

export interface BenchmarkCase {
  id: string;
  domain: string;
  surfaceSymptom: string;
  studentCode: string;
  standardGraderVerdict: "Correct" | "Incorrect" | "Partially Correct";
  faultLineRootNode: string;
  misconceptionCategory: string;
  whyItMatters: string;
  expectedStatus: "detected" | "missed_by_standard";
}

export const BENCHMARK_CASES: BenchmarkCase[] = [
  {
    id: "bench-01",
    domain: "CS / DSA",
    surfaceSymptom: "sum(5) returns 15, so student claims function is correct.",
    studentCode: `function sum(n) {
  if (n === 1) return 1;
  return n + sum(n - 1);
}`,
    standardGraderVerdict: "Correct",
    faultLineRootNode: "base-case-termination",
    misconceptionCategory: "Base-case illusion / happy-path overgeneralization",
    whyItMatters: "Standard grader sees one correct output and passes; FaultLine traces to missing termination for n <= 0.",
    expectedStatus: "detected",
  },
  {
    id: "bench-02",
    domain: "DBMS",
    surfaceSymptom: "Query runs but returns 10x more rows than expected.",
    studentCode: `SELECT o.order_id, c.customer_name
FROM orders o JOIN order_items i ON o.order_id = i.order_id
JOIN customers c2 ON i.item_id = c2.customer_id;`,
    standardGraderVerdict: "Partially Correct",
    faultLineRootNode: "cardinality-uniqueness",
    misconceptionCategory: "Non-unique join key causing row fan-out",
    whyItMatters: "Standard grader may not notice row multiplication; FaultLine flags the cardinality prerequisite.",
    expectedStatus: "detected",
  },
  {
    id: "bench-03",
    domain: "Systems / C",
    surfaceSymptom: "swap(x, y) compiles but x and y are unchanged after the call.",
    studentCode: `void swap(int a, int b) {
  int t = a; a = b; b = t;
}`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "pass-by-value",
    misconceptionCategory: "Confusing pass-by-value with pass-by-reference",
    whyItMatters: "Both graders mark incorrect, but FaultLine pinpoints pass-by-value as the root prerequisite to repair.",
    expectedStatus: "detected",
  },
  {
    id: "bench-04",
    domain: "Math / Discrete",
    surfaceSymptom: "Student proves P(n) for n=5 and claims induction is complete.",
    studentCode: `// Proof sketch: P(5) holds, therefore P(n) holds for all n.`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "inductive-step",
    misconceptionCategory: "Skipping the inductive step; base case only",
    whyItMatters: "FaultLine identifies 'inductive-step' as the missing prerequisite concept, not just 'proof is wrong'.",
    expectedStatus: "detected",
  },
  {
    id: "bench-05",
    domain: "CS / Algorithms",
    surfaceSymptom: "Binary search returns wrong index for arrays with even length.",
    studentCode: `let mid = (low + high) / 2;`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "midpoint-calculation",
    misconceptionCategory: "Integer overflow / floor midpoint on even-length ranges",
    whyItMatters: "Root-node tracing directs repair to midpoint arithmetic, not a generic 'fix binary search'.",
    expectedStatus: "detected",
  },
  {
    id: "bench-06",
    domain: "DBMS",
    surfaceSymptom: "SELECT * FROM table WHERE col = NULL returns zero rows.",
    studentCode: `SELECT * FROM users WHERE email = NULL;`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "null-semantics",
    misconceptionCategory: "Treating NULL as a comparable value instead of IS NULL",
    whyItMatters: "Standard grader marks wrong; FaultLine teaches that NULL requires IS NULL, a prerequisite concept.",
    expectedStatus: "detected",
  },
  {
    id: "bench-07",
    domain: "CS / OOP",
    surfaceSymptom: "Subclass method not called; parent method executes instead.",
    studentCode: `class Parent { show() { print("P"); } }
class Child extends Parent { show() { print("C"); } }
new Child().show();  // prints C (correct), but student thinks it prints P`,
    standardGraderVerdict: "Correct",
    faultLineRootNode: "dynamic-dispatch",
    misconceptionCategory: "Misunderstanding virtual method dispatch / overriding",
    whyItMatters: "Code is correct but student's mental model is wrong; FaultLine surfaces the misconception despite a 'correct' verdict.",
    expectedStatus: "detected",
  },
  {
    id: "bench-08",
    domain: "Math / Calculus",
    surfaceSymptom: "Student differentiates x^2 and gets 2x, claims chain rule not needed.",
    studentCode: `d/dx (x^2) = 2x`,
    standardGraderVerdict: "Correct",
    faultLineRootNode: "chain-rule-applicability",
    misconceptionCategory: "Overgeneralizing simple derivative to composite functions",
    whyItMatters: "Standard grader passes; FaultLine flags that the student may fail on composite functions like sin(x^2).",
    expectedStatus: "detected",
  },
  {
    id: "bench-09",
    domain: "CS / Memory",
    surfaceSymptom: "Use-after-free: pointer dereferenced after free().",
    studentCode: `int *p = malloc(sizeof(int)); free(p); *p = 42;`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "object-lifetime",
    misconceptionCategory: "Confusing pointer validity with memory allocation state",
    whyItMatters: "Root-node tracing points to object lifetime, guiding the student to understand dangling pointers.",
    expectedStatus: "detected",
  },
  {
    id: "bench-10",
    domain: "CS / Concurrency",
    surfaceSymptom: "Counter sometimes less than expected after 1000 increments.",
    studentCode: `// 1000 threads each increment shared counter without lock`,
    standardGraderVerdict: "Incorrect",
    faultLineRootNode: "atomicity-race-condition",
    misconceptionCategory: "Assuming individual increments are atomic without synchronization",
    whyItMatters: "FaultLine identifies the missing synchronization prerequisite, not just 'counter is wrong'.",
    expectedStatus: "detected",
  },
];
