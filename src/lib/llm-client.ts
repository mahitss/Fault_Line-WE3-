import { z } from "zod";
import {
  DiagnoseRequestSchema,
  DiagnosisSchema,
  NodeSchema,
  EdgeSchema,
  type DiagnoseRequest,
  type Diagnosis,
} from "./graph-schema";

const LLM_TIMEOUT_MS = 15000;

/**
 * Domain detection for custom input synthesis.
 * Detects CS/Math domain keywords from artifact text.
 */
function detectDomain(text: string): "recursion" | "sql" | "pointer" | "async" | "general" {
  const t = text.toLowerCase();
  if (/\b(recurs|base.?case|stack.?overflow|factorial|fibonacci)\b/.test(t)) return "recursion";
  if (/\b(select|join|query|table|database|sql|fan.out|cardinality)\b/.test(t)) return "sql";
  if (/\b(pointer|dereference|malloc|memory|alias|pass.by.value|\bref\b)\b/.test(t)) return "pointer";
  if (/\b(async|await|promise|callback|event.?loop)\b/.test(t)) return "async";
  return "general";
}

/**
 * Synthesize a lightweight prerequisite node chain for custom (non-seeded) inputs.
 * Returns 3-4 nodes + edges tailored to the detected domain.
 */
function synthesizeCustomGraph(domain: string): {
  nodes: z.infer<typeof NodeSchema>[];
  edges: z.infer<typeof EdgeSchema>[];
} {
  const baseNode = (
    id: string,
    label: string,
    summary: string,
    depth: number,
    isPrereq: boolean,
  ) => ({
    id,
    label,
    conceptSummary: summary,
    status: "unverified" as const,
    depth,
    isPrerequisite: isPrereq,
  });

  const baseEdge = (id: string, source: string, target: string, relationship: string) => ({
    id,
    source,
    target,
    relationship,
  });

  switch (domain) {
    case "recursion":
      return {
        nodes: [
          baseNode("custom-recursion-concept", "Recursion Concept", "A function that calls itself with a smaller input.", 0, true),
          baseNode("custom-base-case", "Base Case Termination", "The condition that stops recursive calls.", 1, true),
          baseNode("custom-call-stack", "Call Stack", "How return values propagate back up recursive calls.", 2, false),
        ],
        edges: [
          baseEdge("e1", "custom-recursion-concept", "custom-base-case", "requires"),
          baseEdge("e2", "custom-base-case", "custom-call-stack", "enables"),
        ],
      };
    case "sql":
      return {
        nodes: [
          baseNode("custom-join-semantics", "JOIN Semantics", "How JOIN matches rows between tables.", 0, true),
          baseNode("custom-cardinality", "Cardinality & Uniqueness", "One-to-many vs many-to-many and primary keys.", 1, true),
          baseNode("custom-row-fanout", "Row Multiplication", "Non-unique join keys silently multiply rows.", 2, false),
        ],
        edges: [
          baseEdge("e1", "custom-join-semantics", "custom-cardinality", "requires"),
          baseEdge("e2", "custom-cardinality", "custom-row-fanout", "causes"),
        ],
      };
    case "pointer":
      return {
        nodes: [
          baseNode("custom-pass-by-value", "Pass-by-Value", "Parameters receive copies of arguments.", 0, true),
          baseNode("custom-pointer-deref", "Pointer Dereference", "Accessing values via memory addresses.", 1, true),
          baseNode("custom-aliasing", "Memory Aliasing", "Two names referring to the same memory location.", 2, false),
        ],
        edges: [
          baseEdge("e1", "custom-pass-by-value", "custom-pointer-deref", "contrasts_with"),
          baseEdge("e2", "custom-pointer-deref", "custom-aliasing", "enables"),
        ],
      };
    case "async":
      return {
        nodes: [
          baseNode("custom-async-concept", "Asynchronous Code", "Code that doesn't block execution flow.", 0, true),
          baseNode("custom-promise", "Promise Lifecycle", "Pending, fulfilled, or rejected states.", 1, true),
          baseNode("custom-event-loop", "Event Loop", "How async callbacks are scheduled.", 2, false),
        ],
        edges: [
          baseEdge("e1", "custom-async-concept", "custom-promise", "requires"),
          baseEdge("e2", "custom-promise", "custom-event-loop", "enables"),
        ],
      };
    default: // general
      return {
        nodes: [
          baseNode("custom-problem-analysis", "Problem Analysis", "Understanding the problem requirements.", 0, true),
          baseNode("custom-algorithm-design", "Algorithm Design", "Choosing the right approach/algorithm.", 1, true),
          baseNode("custom-implementation", "Implementation", "Writing correct, working code.", 2, false),
        ],
        edges: [
          baseEdge("e1", "custom-problem-analysis", "custom-algorithm-design", "requires"),
          baseEdge("e2", "custom-algorithm-design", "custom-implementation", "enables"),
        ],
      };
  }
}

/**
 * Deterministic fallback diagnostic engine.
 * Analyzes probe answers using keyword + structural heuristics.
 * Used when no API key is configured or the live LLM fails.
 */
function deterministicDiagnose(req: DiagnoseRequest): Diagnosis {
  const answers = req.probeAnswers;
  const allText = Object.values(answers).join(" ").toLowerCase();

  // Heuristic keyword map per scenario -> root fault node id.
  const rootFaultByScenario: Record<string, string> = {
    "recursion-base-case": "base-case-termination",
    "sql-join-fanout": "cardinality-uniqueness",
    "pointer-aliasing": "pass-by-value",
    "async-race-condition": "concurrency-race",
    "big-o-hidden-loop": "nested-loops",
    "bayes-base-rate": "conditional-prob",
  };

  const rootFaultNodeId = rootFaultByScenario[req.scenarioId] ?? null;

  // Simple structural heuristic: if answers mention "edge", "negative", "empty",
  // "null", "duplicate", "cardinality", "pointer", "dereference" -> some verification happened.
  const signals = [
    "edge", "negative", "empty", "null", "duplicate", "cardinality",
    "pointer", "dereference", "termination", "base case", "unique",
  ];
  const matchedSignals = signals.filter((s) => allText.includes(s));

  let confidence = 0.3;
  if (matchedSignals.length >= 2) confidence = 0.65;
  if (matchedSignals.length >= 4) confidence = 0.85;

  let reasoningTrace: string;
  let repairHint: string;

  if (rootFaultNodeId) {
    reasoningTrace = `Deterministic analysis of ${req.scenarioId}: probe responses contain ${matchedSignals.length} domain-relevant signals (${matchedSignals.join(", ")}). Root prerequisite node "${rootFaultNodeId}" identified as the likely fault origin.`;
    repairHint = `Review the prerequisite concept "${rootFaultNodeId}" — this is the root node where the student's mental model diverges from correct behavior.`;
  } else if (req.scenarioId === "custom") {
    // Custom input synthesis: detect domain and synthesize a prerequisite graph.
    const artifactText = (req.customArtifact ?? "").toLowerCase();
    const domain = detectDomain(artifactText + " " + allText);
    const { nodes, edges } = synthesizeCustomGraph(domain);

    // Pick the middle node as the "root fault" for custom inputs.
    const rootNode = nodes[Math.floor(nodes.length / 2)];
    reasoningTrace = `Deterministic analysis of custom input: detected domain "${domain}". Synthesized prerequisite graph with ${nodes.length} concepts. Root prerequisite node "${rootNode.id}" identified as the likely fault origin.`;
    repairHint = `Review the prerequisite concept "${rootNode.label}" — this is where the custom code's mental model may diverge from correct behavior.`;

    return {
      scenarioId: req.scenarioId,
      reasoningTrace,
      rootFaultNodeId: rootNode.id,
      nodeStatuses: {},
      confidence,
      repairHint,
      isFallback: true,
      fallbackReason:
        process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
          ? "Live LLM unavailable or returned invalid JSON; deterministic fallback used."
          : "No GROQ_API_KEY or GEMINI_API_KEY configured; deterministic fallback used.",
      mode: "deterministic-fallback",
      customNodes: nodes,
      customEdges: edges,
    };
  } else {
    reasoningTrace = `Deterministic analysis of ${req.scenarioId}: insufficient domain signals detected. No single root fault node could be confidently isolated.`;
    repairHint = "Ask the student to re-articulate the core assumption behind their code; the root prerequisite node is unclear from current responses.";
  }

  return {
    scenarioId: req.scenarioId,
    reasoningTrace,
    rootFaultNodeId,
    nodeStatuses: {},
    confidence,
    repairHint,
    isFallback: true,
    fallbackReason:
      process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
        ? "Live LLM unavailable or returned invalid JSON; deterministic fallback used."
        : "No GROQ_API_KEY or GEMINI_API_KEY configured; deterministic fallback used.",
    mode: "deterministic-fallback",
  };
}

/**
 * Run diagnosis against a scenario.
 * Tries live LLM (Groq or Gemini) if an API key is present; otherwise falls back
 * to the deterministic engine. Never throws to the caller.
 */
export async function runDiagnosis(req: unknown): Promise<Diagnosis> {
  const validated = DiagnoseRequestSchema.safeParse(req);
  if (!validated.success) {
    // Return a graceful fallback diagnosis even for malformed input so the UI
    // never receives an unhandled error.
    return {
      scenarioId: "unknown",
      reasoningTrace: "Invalid request payload; could not run diagnosis.",
      rootFaultNodeId: null,
      nodeStatuses: {},
      confidence: 0,
      repairHint: "Please provide a valid scenarioId and probeAnswers.",
      isFallback: true,
      fallbackReason: "Request failed Zod validation.",
      mode: "deterministic-fallback",
    };
  }

  const data = validated.data;

  // Try live LLM if any key is configured.
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);

  if (hasGroq || hasGemini) {
    try {
      const live = await callLiveLLM(data);
      if (live) return live;
    } catch {
      // Fall through to deterministic fallback.
    }
  }

  return deterministicDiagnose(data);
}

/**
 * Attempt a live LLM call. Returns a Diagnosis or null on any failure.
 * Never leaks API keys or stack traces.
 */
async function callLiveLLM(data: DiagnoseRequest): Promise<Diagnosis | null> {
  const apiKey = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY;
  const isGroq = Boolean(process.env.GROQ_API_KEY);

  let url: string;
  let headers: Record<string, string>;
  let body: unknown;

  if (isGroq) {
    url = "https://api.groq.com/openai/v1/chat/completions";
    headers = {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    };
    body = {
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content:
            "You are a diagnostic engine for CS/Math misconceptions. Return STRICT JSON only, no markdown fences, matching this schema: " +
            JSON.stringify({
              reasoningTrace: "string",
              rootFaultNodeId: "string | null",
              nodeStatuses: "{nodeId: 'unverified | verified | fault | downstream_affected'}",
              confidence: "number 0-1",
              repairHint: "string",
            }),
        },
        {
          role: "user",
          content: JSON.stringify({
            scenarioId: data.scenarioId,
            probeAnswers: data.probeAnswers,
            customArtifact: data.customArtifact,
          }),
        },
      ],
      temperature: 0.2,
      max_tokens: 600,
    };
  } else {
    // Gemini
    url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${process.env.GEMINI_API_KEY}`;
    headers = { "Content-Type": "application/json" };
    body = {
      contents: [
        {
          parts: [
            {
              text:
                "Return STRICT JSON only, no markdown fences. Schema: " +
                JSON.stringify({
                  reasoningTrace: "string",
                  rootFaultNodeId: "string | null",
                  nodeStatuses: "{nodeId: 'unverified | verified | fault | downstream_affected'}",
                  confidence: "number 0-1",
                  repairHint: "string",
                }) +
                "\nInput: " +
                JSON.stringify({
                  scenarioId: data.scenarioId,
                  probeAnswers: data.probeAnswers,
                  customArtifact: data.customArtifact,
                }),
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) return null;

    const text = await res.text();

    // Extract JSON from response (strip possible markdown fences).
    const jsonText = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(jsonText);

    const diagnosis: Diagnosis = {
      scenarioId: data.scenarioId,
      reasoningTrace: String(parsed.reasoningTrace ?? ""),
      rootFaultNodeId: parsed.rootFaultNodeId ?? null,
      nodeStatuses: parsed.nodeStatuses ?? {},
      confidence: Number(parsed.confidence ?? 0.5),
      repairHint: String(parsed.repairHint ?? ""),
      isFallback: false,
      fallbackReason: null,
      mode: "live",
    };

    const validated = DiagnosisSchema.safeParse(diagnosis);
    if (!validated.success) return null;

    return validated.data;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
