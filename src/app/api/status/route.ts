import { NextResponse } from "next/server";
import { detectConfiguredLlm } from "@/lib/feasiplant/llmClient";

export async function GET() {
  const detected = detectConfiguredLlm();
  return NextResponse.json({
    aiConfigured: detected.provider !== "none",
    provider: detected.provider,
    envVarFound: detected.envVarFound || null,
  });
}
