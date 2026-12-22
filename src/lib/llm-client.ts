import { z } from "zod";
import {
  DiagnoseRequestSchema,
  DiagnosisSchema,
  type DiagnoseRequest,
  type Diagnosis,
} from "./graph-schema";

const LLM_TIMEOUT_MS = 15000;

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
    reasoningTrace = `Deterministic analysis of ${req.scenarioId}: probe responses contain ${
      matchedSignals.length
    } domain-relevant signals (${matchedSignals.join(", ")}). Root prerequisite node "${rootFaultNodeId}" identified as the likely fault origin.`;
    repairHint = `Review the prerequisite concept "${rootFaultNodeId}" — this is the root node where the student's mental model diverges from correct behavior.`;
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
