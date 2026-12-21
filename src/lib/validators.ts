import { z } from "zod";
import {
  DiagnoseRequestSchema,
  DiagnosisSchema,
  ScenarioSchema,
  type DiagnoseRequest,
  type Diagnosis,
  type Scenario,
} from "./graph-schema";

/** Maximum characters permitted per free-text probe answer. */
export const MAX_ANSWER_CHARS = 4000;

/**
 * Validate a diagnose request payload.
 * Returns { success: true, data } or { success: false, error }.
 */
export function validateDiagnoseRequest(input: unknown): {
  success: true;
  data: DiagnoseRequest;
} | { success: false; error: z.ZodError } {
  const result = DiagnoseRequestSchema.safeParse(input);
  if (!result.success) return { success: false, error: result.error };
  return { success: true, data: result.data };
}

/** Validate a scenario object at load time (fail-fast on bad seeded data). */
export function validateScenario(input: unknown): {
  success: true;
  data: Scenario;
} | { success: false; error: z.ZodError } {
  const result = ScenarioSchema.safeParse(input);
  if (!result.success) return { success: false, error: result.error };
  return { success: true, data: result.data };
}

/** Validate a diagnosis object before returning it to the client. */
export function validateDiagnosis(input: unknown): {
  success: true;
  data: Diagnosis;
} | { success: false; error: z.ZodError } {
  const result = DiagnosisSchema.safeParse(input);
  if (!result.success) return { success: false, error: result.error };
  return { success: true, data: result.data };
}

/** Sanitize user-provided text: strip control characters, bound length. */
export function sanitizeText(input: string, maxChars = MAX_ANSWER_CHARS): string {
  return input
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, "")
    .trim()
    .slice(0, maxChars);
}
