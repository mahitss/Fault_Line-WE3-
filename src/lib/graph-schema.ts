import { z } from "zod";

/** Status of a prerequisite concept node in the fault graph. */
export type NodeStatus = "unverified" | "verified" | "fault" | "downstream_affected";

/** A prerequisite concept node. */
export const NodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  conceptSummary: z.string(),
  status: z.enum(["unverified", "verified", "fault", "downstream_affected"]),
  depth: z.number().int().nonnegative(),
  isPrerequisite: z.boolean(),
});

export type Node = z.infer<typeof NodeSchema>;

/** A directed edge in the prerequisite graph. */
export const EdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  relationship: z.string(),
});

export type Edge = z.infer<typeof EdgeSchema>;

/** A counterfactual probe question presented to the student. */
export const ProbeSchema = z.object({
  id: z.string(),
  question: z.string(),
  targetNodeId: z.string(),
  expectedInsight: z.string(),
});

export type Probe = z.infer<typeof ProbeSchema>;

/** A clickable perturbation case for the "Break It Live" simulator. */
export const PerturbationCaseSchema = z.object({
  id: z.string(),
  label: z.string(),
  inputSummary: z.string(),
  studentAssumption: z.string(),
  actualBehavior: z.string(),
  breaksInvariant: z.enum(["holds", "edge-case", "breaks"]),
});

export type PerturbationCase = z.infer<typeof PerturbationCaseSchema>;

/** A full prerequisite-graph scenario (seeded misconception). */
export const ScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  domain: z.string(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  artifactCode: z.string(),
  artifactPrompt: z.string(),
  description: z.string(),
  nodes: z.array(NodeSchema),
  edges: z.array(EdgeSchema),
  probes: z.array(ProbeSchema),
  microRepair: z.object({
    challengeId: z.string(),
    question: z.string(),
    options: z.array(z.string()),
    correctOptionIndex: z.number().int().min(0).max(2),
    reasoningPrompt: z.string(),
  }),
  /** Optional pre-filled flawed probe answers for 1-click judge demo. */
  sampleAnswers: z.record(z.string(), z.string()).optional(),
  /** Optional perturbation cases for the "Break It Live" simulator. */
  perturbationCases: z.array(PerturbationCaseSchema).optional(),
});

export type Scenario = z.infer<typeof ScenarioSchema>;

/** Result of running a diagnostic trace against a scenario. */
export const DiagnosisSchema = z.object({
  scenarioId: z.string(),
  reasoningTrace: z.string(),
  rootFaultNodeId: z.string().nullable(),
  nodeStatuses: z.record(z.string(), z.enum(["unverified", "verified", "fault", "downstream_affected"])),
  confidence: z.number().min(0).max(1),
  repairHint: z.string(),
  isFallback: z.boolean(),
  fallbackReason: z.string().nullable(),
  mode: z.enum(["live", "deterministic-fallback"]),
  /** Optional dynamically synthesized nodes for custom (non-seeded) inputs. */
  customNodes: z.array(NodeSchema).optional(),
  /** Optional dynamically synthesized edges for custom (non-seeded) inputs. */
  customEdges: z.array(EdgeSchema).optional(),
  /** Optional server-side diagnosis latency in milliseconds. */
  latencyMs: z.number().int().nonnegative().optional(),
});

export type Diagnosis = z.infer<typeof DiagnosisSchema>;

/** Request body for POST /api/diagnose. */
export const DiagnoseRequestSchema = z.object({
  scenarioId: z.string(),
  probeAnswers: z.record(z.string(), z.string().max(4000)),
  customArtifact: z.string().max(4000).optional(),
});

export type DiagnoseRequest = z.infer<typeof DiagnoseRequestSchema>;
