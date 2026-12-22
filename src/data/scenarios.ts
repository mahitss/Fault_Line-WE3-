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
  {
    id: "async-race-condition",
    title: "Async Race Condition",
    domain: "Systems / JavaScript",
    difficulty: "advanced",
    artifactPrompt:
      "Review the student's async code below. It fetches two independent resources and displays both results. It works when response A arrives first, but breaks when response B arrives first. Identify the broken prerequisite concept.",
    artifactCode: `let results = {};
fetch('/api/user').then(res => res.json()).then(data => {
  results.user = data.name;
  render(results);
});
fetch('/api/settings').then(res => res.json()).then(data => {
  results.settings = data.theme;
  render(results);
});
function render(data) {
  document.getElementById('output').textContent = 
    \`\${data.user || 'loading...'} - \${data.settings || 'loading...'}\`;
}`,

    description:
      "The student fires two concurrent fetches and assumes both callbacks complete in launch order. When the second fetch resolves first, `render` displays stale/missing data for the not-yet-resolved resource — a classic race condition from missing concurrency control.",
    nodes: [
      {
        id: "async-concept",
        label: "Async Concept",
        conceptSummary: "Asynchronous operations run independently and complete at unpredictable times.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "concurrency-race",
        label: "Concurrency / Race Condition",
        conceptSummary: "When two or more operations access shared state concurrently, the final result depends on timing/order — not guaranteed sequential execution.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "promise-chaining",
        label: "Promise Chaining",
        conceptSummary: "Promise .then() callbacks execute only after their preceding promise settles; dependent work must be chained.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
      {
        id: "shared-state",
        label: "Shared State Mutation",
        conceptSummary: "Mutating a shared object from multiple asynchronous callbacks creates non-deterministic output unless synchronized.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
    ],
    edges: [
      { id: "e1", source: "async-concept", target: "concurrency-race", relationship: "requires" },
      { id: "e2", source: "async-concept", target: "promise-chaining", relationship: "enables" },
      { id: "e3", source: "concurrency-race", target: "shared-state", relationship: "causes" },
      { id: "e4", source: "promise-chaining", target: "shared-state", relationship: "prevents" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why does swapping the fetch order change what gets displayed?",
        targetNodeId: "concurrency-race",
        expectedInsight: "Because both fetches run concurrently and write to the same shared `results` object, whichever resolves last determines what `render` sees.",
      },
      {
        id: "probe-2",
        question: "What prerequisite concept did the student misunderstand about async code?",
        targetNodeId: "promise-chaining",
        expectedInsight: "The student assumed callbacks fire in launch order, but Promise callbacks fire in resolution order — dependent logic must be chained, not assumed sequential.",
      },
    ],
    sampleAnswers: {
      "probe-1": "Both fetches run at the same time; whichever finishes last writes to the shared object last, so the display depends on network timing.",
      "probe-2": "The student thought callbacks run in launch order, but they run in resolution order — you must chain dependent work with .then() or async/await.",
    },
    perturbationCases: [
      {
        id: "pert-async-race",
        label: "Two Fast Fetches",
        inputSummary: "Both API calls resolve in under 10ms.",
        studentAssumption: "Both finish instantly, so order doesn't matter.",
        actualBehavior: "Even fast fetches can resolve in any order; shared state is still written non-deterministically.",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-async-sync",
        label: "Synchronous Equivalent",
        inputSummary: "Two sequential synchronous function calls.",
        studentAssumption: "Since calls are back-to-back, they run in order.",
        actualBehavior: "With synchronous calls, order is guaranteed — but async callbacks are not.",
        breaksInvariant: "holds",
      },
      {
        id: "pert-async-chained",
        label: "Chained Promises",
        inputSummary: "fetch().then(res => fetch().then(...)) pattern.",
        studentAssumption: "Chaining guarantees order.",
        actualBehavior: "Chaining DOES guarantee order — this is the correct fix for the race condition.",
        breaksInvariant: "holds",
      },
    ],
    microRepair: {
      challengeId: "repair-async-race",
      question: "Which change guarantees correct results regardless of fetch order?",
      options: [
        "Wrap both fetches in Promise.all()",
        "Chain the second fetch inside the first fetch's .then()",
        "Add a setTimeout before rendering",
      ],
      correctOptionIndex: 1,
      reasoningPrompt:
        "Chaining the second fetch inside the first's .then() callback ensures the second fetch only starts after the first completes, eliminating the race.",
    },
  },
  {
    id: "big-o-hidden-loop",
    title: "Big-O Hidden Loop",
    domain: "Algorithms / DSA",
    difficulty: "intermediate",
    artifactPrompt:
      "Review the student's function below. It processes an array of numbers and appears linear, but runs slowly on large inputs. Identify the broken prerequisite concept.",
    artifactCode: `function findDuplicates(numbers) {
  const result = [];
  for (let i = 0; i < numbers.length; i++) {
    if (numbers.includes(numbers[i])) {
      result.push(numbers[i]);
    }
  }
  return result;
}

// Student claims: \"O(n) because there's one loop.\"
// But on an array of 10,000 numbers, it takes seconds instead of milliseconds.`,

    description:
      "The student sees one explicit for-loop and assumes O(n), but `Array.prototype.includes()` is itself an O(n) linear scan nested inside the loop — producing O(n^2) behavior that only appears on larger inputs.",
    nodes: [
      {
        id: "big-o-concept",
        label: "Big-O Notation",
        conceptSummary: "Big-O describes how an algorithm's runtime grows relative to input size, ignoring constant factors.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "nested-loops",
        label: "Nested Loop Complexity",
        conceptSummary: "A loop inside another loop multiplies their complexities: O(n) × O(n) = O(n^2).",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "hidden-loops",
        label: "Hidden Loops in Built-ins",
        conceptSummary: "Array methods like .includes(), .indexOf(), and .find() perform hidden linear scans — they are not O(1).",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "input-scaling",
        label: "Input Scaling",
        conceptSummary: "Algorithms that work fine on small inputs can degrade badly as input size grows — complexity only shows at scale.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
    ],
    edges: [
      { id: "e1", source: "big-o-concept", target: "nested-loops", relationship: "requires" },
      { id: "e2", source: "big-o-concept", target: "hidden-loops", relationship: "enables" },
      { id: "e3", source: "nested-loops", target: "input-scaling", relationship: "causes" },
      { id: "e4", source: "hidden-loops", target: "input-scaling", relationship: "causes" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why is this O(n^2) instead of O(n)?",
        targetNodeId: "nested-loops",
        expectedInsight: "The `.includes()` call inside the for-loop is itself an O(n) scan, so you have a loop inside a loop — O(n × n) = O(n^2).",
      },
      {
        id: "probe-2",
        question: "Which prerequisite concept did the student overlook?",
        targetNodeId: "hidden-loops",
        expectedInsight: "The student forgot that built-in array methods like .includes() are themselves O(n) operations, not O(1).",
      },
    ],
    sampleAnswers: {
      "probe-1": "The `.includes()` call inside the for-loop is itself an O(n) scan, making it O(n × n) = O(n^2) overall.",
      "probe-2": "The student forgot that Array.includes() is itself a linear scan — a hidden loop inside their explicit loop.",
    },
    perturbationCases: [
      {
        id: "pert-bigo-small",
        label: "Small Array (n=10)",
        inputSummary: "[1, 2, 3, 4, 5]",
        studentAssumption: "Runs instantly, looks O(n).",
        actualBehavior: "Runs instantly even with O(n^2) because n is tiny — complexity only shows at scale.",
        breaksInvariant: "holds",
      },
      {
        id: "pert-bigo-large",
        label: "Large Array (n=10000)",
        inputSummary: "Array of 10,000 random numbers.",
        studentAssumption: "Still fast because there's only one visible loop.",
        actualBehavior: "Takes seconds — O(n^2) = 100,000,000 operations becomes visible at scale.",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-bigo-set",
        label: "Using a Set",
        inputSummary: "Replace .includes() with a Set lookup.",
        studentAssumption: "Set lookups are O(1), so the whole thing becomes O(n).",
        actualBehavior: "Correct — Set.has() is O(1) average case, eliminating the hidden loop.",
        breaksInvariant: "holds",
      },
    ],
    microRepair: {
      challengeId: "repair-bigo-hidden-loop",
      question: "Which change makes this O(n) instead of O(n^2)?",
      options: [
        "Use .includes() inside the loop",
        "Use a Set to track seen values",
        "Sort the array first",
      ],
      correctOptionIndex: 1,
      reasoningPrompt:
        "A Set provides O(1) average-case lookups, replacing the O(n) .includes() scan — turning O(n^2) into O(n).",
    },
  },
  {
    id: "bayes-base-rate",
    title: "Bayes' Base-Rate Fallacy",
    domain: "Probability / Math",
    difficulty: "intermediate",
    artifactPrompt:
      "Review the student's reasoning below. A disease affects 1% of the population. A test is 99% accurate for both positive and negative cases. If a person tests positive, what's the probability they actually have the disease?\n\nStudent's answer: \"99% — the test is 99% accurate.\"\nIdentify the broken prerequisite concept.",
    artifactCode: `// Student's mental model:
P(disease | positive) = P(positive | disease) = 99%

// Correct Bayesian calculation:
P(disease | positive) = P(positive | disease) * P(disease) / P(positive)
// = 0.99 * 0.01 / (0.99 * 0.01 + 0.01 * 0.99)
// = 0.0099 / 0.0198 ≈ 0.50 (50%)`,

    description:
      "The student confuses P(positive | disease) with P(disease | positive) — ignoring the base rate (prevalence) of the disease. Even with a highly accurate test, a positive result only means ~50% chance of having the disease when the disease is rare (1% prevalence).",
    nodes: [
      {
        id: "bayes-concept",
        label: "Bayes' Theorem",
        conceptSummary: "P(A|B) = P(B|A) × P(A) / P(B) — updates prior probability with new evidence.",
        status: "unverified",
        depth: 0,
        isPrerequisite: true,
      },
      {
        id: "base-rate",
        label: "Base Rate / Prior Probability",
        conceptSummary: "The prior probability of an event before seeing evidence — ignoring it leads to the base-rate fallacy.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "conditional-prob",
        label: "Conditional Probability",
        conceptSummary: "P(A|B) ≠ P(B|A) — the probability of A given B is different from the probability of B given A.",
        status: "unverified",
        depth: 1,
        isPrerequisite: true,
      },
      {
        id: "false-positive",
        label: "False Positive Rate",
        conceptSummary: "Even rare false positives can overwhelm rare true positives when the base rate is low.",
        status: "unverified",
        depth: 2,
        isPrerequisite: false,
      },
    ],
    edges: [
      { id: "e1", source: "bayes-concept", target: "base-rate", relationship: "requires" },
      { id: "e2", source: "bayes-concept", target: "conditional-prob", relationship: "enables" },
      { id: "e3", source: "base-rate", target: "false-positive", relationship: "influences" },
      { id: "e4", source: "conditional-prob", target: "false-positive", relationship: "contextualizes" },
    ],
    probes: [
      {
        id: "probe-1",
        question: "Why is the answer ~50% and not 99%?",
        targetNodeId: "base-rate",
        expectedInsight: "Because the disease is rare (1% prevalence), most positive tests come from the 1% false-positive rate among the 99% healthy population, not the 99% true-positive rate among the 1% diseased.",
      },
      {
        id: "probe-2",
        question: "What did the student confuse?",
        targetNodeId: "conditional-prob",
        expectedInsight: "The student confused P(positive | disease) [99%] with P(disease | positive) [~50%] — they're not the same.",
      },
    ],
    sampleAnswers: {
      "probe-1": "Because the disease is rare (1%), most positive tests come from healthy people — the base rate dominates, making the answer ~50% not 99%.",
      "probe-2": "The student confused P(positive|disease) with P(disease|positive) — Bayes' theorem requires the base rate.",
    },
    perturbationCases: [
      {
        id: "pert-bayes-rare",
        label: "Rare Disease (1%)",
        inputSummary: "Disease affects 1% of population, test is 99% accurate.",
        studentAssumption: "99% accurate test → 99% chance you have it if positive.",
        actualBehavior: "Only ~50% — rare disease means most positives are false positives from the healthy majority.",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-bye-common",
        label: "Common Disease (50%)",
        inputSummary: "Disease affects 50% of population, test is 99% accurate.",
        studentAssumption: "Still ~50% because test is 99% accurate.",
        actualBehavior: "~99% — when disease is common, most positive tests are true positives.",
        breaksInvariant: "breaks",
      },
      {
        id: "pert-bye-perfect",
        label: "Perfect Test (100% accurate)",
        inputSummary: "Test has 0% false positives and 0% false negatives.",
        studentAssumption: "100% — perfect test means perfect answer.",
        actualBehavior: "100% — with no false positives, every positive is a true positive.",
        breaksInvariant: "holds",
      },
    ],
    microRepair: {
      challengeId: "repair-bayes-base-rate",
      question: "What should the student multiply P(positive|disease) by?",
      options: [
        "P(disease) — the base rate / prior probability",
        "P(positive) — the total probability of testing positive",
        "Nothing — just use 99%",
      ],
      correctOptionIndex: 0,
      reasoningPrompt:
        "Bayes' theorem: P(disease|positive) = P(positive|disease) × P(disease) / P(positive). The missing factor is the base rate P(disease).",
    },
  },
];
