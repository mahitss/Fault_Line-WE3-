import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode =
    process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY
      ? ("live" as const)
      : ("deterministic-fallback" as const);

  return NextResponse.json({
    status: "ok",
    mode,
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  });
}
