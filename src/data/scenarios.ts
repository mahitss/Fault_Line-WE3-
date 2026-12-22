import type { Scenario, PerturbationCase } from "@/lib/graph-schema";

/**
 * 3 Rich Seeded Scenarios — CS/Math misconceptions with prerequisite fault graphs.
 * Each scenario is click-to-load for judges at ConstructEd 2026.
 */

export const SCENARIOS: Scenario[] = [
  {
    id: "recursion-base-case",
    title: "Recursion Base Case Illusion",
    domain: "CS / DSA",
    difficulty: "intermediate",
    artifactPrompt:
      "Review the student's recursive function below. It returns the correct value for n=5, but breaks on negative inputs and edge cases. Identify the broken prerequisite concept.",
    artifactCode: `function sum(n) {
  if (n === 1) return 1;
  return n + sum(n - 1);
}

// Student claims: "sum(5) = 15, so the function works."
// But: sum(0), sum(-3), sum(1.5) all crash or recurse forever.`,

    description:
      "The student believes a correct output on one input (n=5) proves the function is correct. They lack a robust mental model of base-case termination and call-stack unwinding for edge inputs.",
    nodes: [
      {
        id: "recursion-concept",
        label: "Recursion Concept",
        conceptSummary: "A function that calls itself with a smaller input until reaching a base case.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "base-case-termination",
        label: "Base Case Termination",
        conceptSummary: "The condition that stops recursive calls; without it (or with a wrong one), the stack overflows.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "call-stack-unwinding",
        label: "Call Stack Unwinding",
        conceptSummary: "How return values propagate back up the chain of recursive calls.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
      {
        id: "edge-input-handling",
        label: "Edge Input Handling",
        conceptSummary: "Correctly handling n <= 0, non-integers, and other out-of-domain inputs.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
    ],
    edges: [
      { id: "e1", source: "recursion-concept", target: "base-case-termination", relationship: "requires" },
      { id: "e2", source: "recursion-concept", target: "call-stack-unwinding", relationship: "enables" },
      { id: "e3", source: "base-case-termination", target: "edge-input-handling", relationship: "protects" },
      { id: "e4", source: "call-stack-unwinding", target: "edge-input-handling", relationship: "informs" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why does sum(-3) never stop recursing? What base case is missing or wrong?",
        targetNodeId: "base-case-termination",
        expectedInsight: "The base case only checks n === 1, so negative inputs skip it and recurse downward forever.",
      },
      {
        id: "probe-2",
        question: "If sum(5) returns 15, does that prove the base case is correct? Why or why not?",
        targetNodeId: "edge-input-handling",
        expectedInsight: "No — one correct output on a happy-path input does not validate termination for all inputs.",
      },
    ],
    sampleAnswers: {
      "probe-1": "The base case only checks n === 1, so sum(-3) skips it entirely and keeps recursing downward forever — there's nothing to stop the stack.",
      "probe-2": "No. sum(5) = 15 is just the happy path; one correct output doesn't prove the base case handles n <= 0 or non-integers.",
    },
    perturbationCases: [
      {
        id: "pert-recursion-5",
        label: "n = 5",
        inputSummary: "sum(5)",
        studentAssumption: "sum(5) = 15 — function works correctly.",
        actualBehavior: "sum(5) returns 15 via correct base-case chain.",
        breaksInvariant: "holds",
      },
      {
        id: "pert-recursion-0",
        label: "n = 0",
        inputSummary: "sum(0)",
        studentAssumption: "Returns 0 or works similarly to sum(5).",
        actualBehavior: "Base case n === 1 is never reached; recurse into sum(-1), sum(-2)... infinite recursion.",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-recursion-neg3",
        label: "n = -3",
        inputSummary: "sum(-3)",
        studentAssumption: "Student might assume it handles negative gracefully.",
        actualBehavior: "n === 1 never reached; sum(-4), sum(-5)... infinite recursion until stack overflow.",
        breaksInvariant: "breaks",
      },
    ],
    microRepair: {
      challengeId: "repair-recursion-base-case",
      question: "Which change best fixes the base case for all integer inputs n >= 0?",
      options: [
        "Change n === 1 to n <= 0 and return 0",
        "Add a print statement before the recursive call",
        "Remove the base case entirely",
      ],
      correctOptionIndex: 0,
      reasoningPrompt:
        "The base case must catch every input that should stop recursion. n <= 0 returning 0 handles zero and negatives, terminating the stack.",
    },
  },
  {
    id: "sql-join-fanout",
    title: "SQL JOIN Fan-Out Bug",
    domain: "DBMS",
    difficulty: "intermediate",
    artifactPrompt:
      "Review the student's SQL query. It runs without errors but returns far more rows than expected. Identify the missing prerequisite concept.",
    artifactCode: `SELECT o.order_id, c.customer_name, i.item_name
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
JOIN order_items i ON o.order_id = i.order_id
JOIN customers c2 ON i.item_id = c2.customer_id
WHERE o.order_date >= '2024-01-01';`,

    description:
      "The student joins order_items back to customers on item_id = customer_id, a semantically meaningless condition that silently multiplies rows (cartesian fan-out) because they don't understand cardinality and primary-key uniqueness.",
    nodes: [
      {
        id: "join-semantics",
        label: "JOIN Semantics",
        conceptSummary: "How JOIN matches rows between tables based on a join condition.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "cardinality-uniqueness",
        label: "Cardinality & Uniqueness",
        conceptSummary: "Understanding one-to-many vs many-to-many and why primary keys must be unique.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "primary-key-constraints",
        label: "Primary Key Constraints",
        conceptSummary: "The role of PKs in uniquely identifying rows and preventing ambiguous joins.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
      {
        id: "row-multiplication",
        label: "Row Multiplication (Fan-Out)",
        conceptSummary: "How a non-unique join key silently multiplies result rows.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
    ],
    edges: [
      { id: "e1", source: "join-semantics", target: "cardinality-uniqueness", relationship: "requires" },
      { id: "e2", source: "join-semantics", target: "row-multiplication", relationship: "explains" },
      { id: "e3", source: "cardinality-uniqueness", target: "primary-key-constraints", relationship: "enforces" },
      { id: "e4", source: "primary-key-constraints", target: "row-multiplication", relationship: "prevents" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why does joining order_items to customers on item_id = customer_id multiply rows?",
        targetNodeId: "cardinality-uniqueness",
        expectedInsight: "item_id is not unique in customers; multiple customers can match the same item_id, causing a cartesian fan-out.",
      },
      {
        id: "probe-2",
        question: "What prerequisite concept did the student misunderstand about primary keys?",
        targetNodeId: "primary-key-constraints",
        expectedInsight: "Primary keys must uniquely identify a row; joining on a non-unique column breaks cardinality assumptions.",
      },
    ],
    sampleAnswers: {
      "probe-1": "Joining on item_id = customer_id matches multiple customers to the same item because item_id isn't unique — that's a cartesian fan-out.",
      "probe-2": "Primary keys must uniquely identify each row. Joining on a non-unique column like item_id breaks the cardinality assumption.",
    },
    perturbationCases: [
      {
        id: "pert-sql-1to1",
        label: "1:1 Unique Orders",
        inputSummary: "JOIN orders o JOIN order_items i ON o.order_id = i.order_id",
        studentAssumption: "Each order has exactly one order_items row; results match orders 1:1.",
        actualBehavior: "Each order_id in order_items is unique, so no row multiplication occurs.",
        breaksInvariant: "holds",
      },
      {
        id: "pert-sql-1toN",
        label: "1:N Multiple Line Items",
        inputSummary: "JOIN orders o JOIN order_items i ON o.order_id = i.order_id",
        studentAssumption: "Each order appears once in results.",
        actualBehavior: "An order with 3 line items appears 3 times — row multiplication (fan-out).",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-sql-nullFK",
        label: "NULL Foreign Key",
        inputSummary: "JOIN orders o LEFT JOIN customers c ON o.customer_id = c.customer_id",
        studentAssumption: "NULL customer_id still matches something.",
        actualBehavior: "NULL never equals anything (even NULL); the row is dropped from INNER JOIN results.",
        breaksInvariant: "edge-case",
      },
    ],
    microRepair: {
      challengeId: "repair-sql-join",
      question: "Which join condition correctly links order_items to its parent order?",
      options: [
        "JOIN order_items i ON o.order_id = i.order_id",
        "JOIN order_items i ON i.item_id = c.customer_id",
        "JOIN order_items i ON i.item_id = o.order_id",
      ],
      correctOptionIndex: 0,
      reasoningPrompt:
        "order_items belongs to an order via order_id, so the join must match o.order_id = i.order_id, a unique-to-many relationship.",
    },
  },
  {
    id: "pointer-aliasing",
    title: "C Pointer Aliasing Trap",
    domain: "Systems / Memory",
    difficulty: "advanced",
    artifactPrompt:
      "Review the student's C function. It appears to swap two values, but the caller sees no change. Identify the broken prerequisite concept.",
    artifactCode: `void swap(int a, int b) {
  int temp = a;
  a = b;
  b = temp;
}

// In main:
// int x = 5, y = 10;
// swap(x, y);
// printf("%d %d", x, y);  // prints "5 10" — no change!`,

    description:
      "The student conflates pass-by-value with pointer dereferencing. swap receives copies of x and y, so mutating the local parameters does not affect the original variables in main.",
    nodes: [
      {
        id: "pass-by-value",
        label: "Pass-by-Value",
        conceptSummary: "Function parameters receive copies of arguments; mutations inside the function do not affect the caller's variables.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "pointer-dereference",
        label: "Pointer Dereference",
        conceptSummary: "Using *ptr to access or modify the value stored at a memory address.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "memory-aliasing",
        label: "Memory Aliasing",
        conceptSummary: "When two names refer to the same memory location; relevant when passing pointers.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
      {
        id: "stack-vs-heap",
        label: "Stack vs Heap",
        conceptSummary: "Local variables live on the stack; heap memory persists beyond function scope.",
        status: "unverified",
        depth: 1,
        isPrerequisite: false,
      },
    ],
    edges: [
      { id: "e1", source: "pass-by-value", target: "pointer-dereference", relationship: "contrasts_with" },
      { id: "e2", source: "pass-by-value", target: "stack-vs-heap", relationship: "relates_to" },
      { id: "e3", source: "pointer-dereference", target: "memory-aliasing", relationship: "enables" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why does swap(x, y) not change x and y in main?",
        targetNodeId: "pass-by-value",
        expectedInsight: "x and y are passed by value; swap works on local copies, not the originals.",
      },
      {
        id: "probe-2",
        question: "How would you fix swap so it actually mutates the caller's variables?",
        targetNodeId: "pointer-dereference",
        expectedInsight: "Pass pointers (int *a, int *b) and dereference them to write back to the original memory addresses.",
      },
    ],
    sampleAnswers: {
      "probe-1": "swap receives copies of x and y (pass-by-value). Mutating the local parameters inside swap doesn't affect the originals in main.",
      "probe-2": "Pass pointers (int *a, int *b) and dereference them so swap writes back to the original memory addresses in main.",
    },
    perturbationCases: [
      {
        id: "pert-pointer-distinct",
        label: "Distinct Buffers",
        inputSummary: "swap(&x, &y) where x and y are at different addresses.",
        studentAssumption: "After swap, x has y's old value and y has x's old value.",
        actualBehavior: "Pointers point to different locations; dereferencing and swapping works correctly.",
        breaksInvariant: "holds",
      },
      {
        id: "pert-pointer-aliased",
        label: "Aliased Pointers (a == b)",
        inputSummary: "swap(&x, &x) where both pointers point to the same address.",
        studentAssumption: "Value stays the same since both point to same memory.",
        actualBehavior: "First line writes *a = *b (same value), second writes *b = *a (same value) — works, but misleading.",
        breaksInvariant: "edge-case",
      },
      {
        id: "pert-pointer-passval",
        label: "Pass-by-Value Copy",
        inputSummary: "swap(x, y) where x and y are int values (not pointers).",
        studentAssumption: "After swap, x and y are swapped in main.",
        actualBehavior: "swap receives copies; mutations happen on local copies only; x and y unchanged in main.",
        breaksInvariant: "breaks",
      },
    ],
    microRepair: {
      challengeId: "repair-pointer-alias",
      question: "Which signature lets swap mutate the caller's variables?",
      options: [
        "void swap(int a, int b)",
        "void swap(int *a, int *b)",
        "void swap(int &a, int &b)",
      ],
      correctOptionIndex: 1,
      reasoningPrompt:
        "Pointers carry the memory address of the caller's variables, so dereferencing inside swap writes back to the originals.",
    },
  },
];
