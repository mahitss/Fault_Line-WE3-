import { NextResponse } from "next/server";
import { runDiagnosis } from "@/lib/llm-client";
import { validateDiagnoseRequest } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Malformed JSON body" }, { status: 400 });
    }

    const validated = validateDiagnoseRequest(body);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload",
          details: validated.error.issues.map((i) => i.path.join(".") + ": " + i.message),
        },
        { status: 400 }
      );
    }

    const diagnosis = await runDiagnosis(validated.data);

    return NextResponse.json({
      ...diagnosis,
      mode: process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
        ? "live"
        : "deterministic-fallback",
    });
  } catch {
    // Never leak stack traces or internal details to the client.
    return NextResponse.json(
      { error: "Unable to process diagnosis request." },
      { status: 500 }
    );
  }
}
