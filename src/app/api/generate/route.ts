/**
 * POST /api/generate
 *
 * Server-side AI generation endpoint.
 * Validates input, applies rate limiting, calls the configured AI provider,
 * and returns schema-validated output. API keys never leave the server.
 */

import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/security/rate-limit";
import { generateRequestSchema } from "@/lib/validation/schemas";
import { createProvider, resolveProviderName, isAIConfigured } from "@/lib/ai/provider";

// Per-IP rate limit: 20 requests per 15 minutes
const RATE_LIMIT = { limit: 20, windowMs: 15 * 60 * 1000 };

export async function POST(req: NextRequest) {
  try {
    // Identify client by IP for rate limiting (forwarded header when behind proxy)
    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded?.split(",")[0]?.trim() || "unknown";

    const limitResult = rateLimit(clientIp, RATE_LIMIT.limit, RATE_LIMIT.windowMs);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again later.", retryAfter: limitResult.resetAt },
        { status: 429, headers: { "Retry-After": String(Math.ceil((limitResult.resetAt - Date.now()) / 1000)) } }
      );
    }

    // Parse and validate request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const parsed = generateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input.", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const providerName = resolveProviderName();
    const configured = isAIConfigured(providerName);

    if (!configured) {
      // No credentials: return clearly labeled sample content, never presented as live AI
      const provider = createProvider(providerName);
      const result = await provider.generate(parsed.data.input);
      return NextResponse.json({
        success: true,
        content: result.content,
        isSample: true,
        message: "No AI provider configured. Showing sample preview.",
      });
    }

    const provider = createProvider(providerName);
    const result = await provider.generate(parsed.data.input);

    return NextResponse.json({
      success: true,
      content: result.content,
      isSample: result.isSample,
    });
  } catch (error) {
    console.error("[generate] unexpected error:", error);

    if (error instanceof Error && error.message.includes("timed out")) {
      return NextResponse.json({ error: "AI request timed out. Please try again." }, { status: 504 });
    }

    return NextResponse.json({ error: "Generation failed. Please try again." }, { status: 500 });
  }
}
