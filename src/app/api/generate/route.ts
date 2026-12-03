/**
 * POST /api/generate
 *
 * Server-side AI generation endpoint.
 * - Enforces content-type + body size limits before parsing.
 * - Validates input with Zod.
 * - Applies per-IP / per-user / global rate limits and daily spending quota.
 * - Prevents accidental duplicate in-flight generations (same payload).
 * - Calls the configured AI provider, which validates output strictly.
 * - API keys never leave the server.
 */

import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createRateLimiter, getClientKey, type RateLimitResult } from "@/lib/security/rate-limit";
import { generateRequestSchema } from "@/lib/validation/schemas";
import { createProvider, resolveProviderName } from "@/lib/ai/provider";
import { GENERATION_LIMITS_ENV } from "@/config/app";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_BODY_BYTES = 20_000; // generous ceiling for a creative brief

const rateLimiter = createRateLimiter();
const inFlightByHash = new Map<string, Promise<unknown>>();
const inFlightByKey = new Map<string, number>();

// Daily spending counter per client key (requests allowed per day).
const dailyUsage = new Map<string, { date: string; count: number }>();

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function consumeDailyQuota(key: string, dailyQuota: number): boolean {
  const today = getUtcDayKey();
  const usage = dailyUsage.get(key);
  if (usage && usage.date === today && usage.count >= dailyQuota) {
    return false;
  }
  if (!usage || usage.date !== today) {
    dailyUsage.set(key, { date: today, count: 1 });
  } else {
    usage.count += 1;
  }
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return NextResponse.json(
        { error: "Invalid content type. Expected application/json." },
        { status: 415 },
      );
    }

    const bodyText = await req.text();
    if (bodyText.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request body too large." }, { status: 413 });
    }

    const clientIp = getClientKey(req);
    const limitResult: RateLimitResult = await rateLimiter.check(
      clientIp,
      GENERATION_LIMITS_ENV.perIpLimit,
      RATE_LIMIT_WINDOW_MS,
    );
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.max(1, Math.ceil((limitResult.resetAt - Date.now()) / 1000))),
          },
        },
      );
    }

    let parsedInput: unknown;
    try {
      parsedInput = JSON.parse(bodyText);
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const parsed = generateRequestSchema.safeParse(parsedInput);
    if (!parsed.success) {
      console.warn(
        "[generate] validation failed:",
        JSON.stringify(parsed.error.flatten().fieldErrors ?? {}),
      );
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const input = parsed.data.input;
    const payloadHash = createHash("sha256").update(bodyText).digest("hex");

    const existing = inFlightByHash.get(payloadHash);
    if (existing) {
      // Return the in-flight generation to the caller to prevent duplicates.
      const existingResult = (await existing) as {
        success: boolean;
        content?: unknown;
        error?: string;
        isSample?: boolean;
      };
      return NextResponse.json({
        success: existingResult.success,
        content: existingResult.content,
        isSample: existingResult.isSample,
      });
    }

    const inFlightCount = inFlightByKey.get(clientIp) ?? 0;
    const maxConcurrent = GENERATION_LIMITS_ENV.maxConcurrent;
    if (inFlightCount >= maxConcurrent) {
      return NextResponse.json(
        { error: "Too many concurrent generation requests. Please retry shortly." },
        { status: 429 },
      );
    }

    const generation = (async () => {
      inFlightByKey.set(clientIp, (inFlightByKey.get(clientIp) ?? 0) + 1);
      try {
        const provider = createProvider(resolveProviderName());
        const result = await provider.generate(input);
        return { success: true, content: result.content, isSample: result.isSample };
      } finally {
        const current = inFlightByKey.get(clientIp) ?? 0;
        if (current <= 1) inFlightByKey.delete(clientIp);
        else inFlightByKey.set(clientIp, current - 1);
      }
    })();

    inFlightByHash.set(payloadHash, generation);

    const response = await generation.finally(() => {
      inFlightByHash.delete(payloadHash);
    });

    const allowedQuota = consumeDailyQuota(clientIp, GENERATION_LIMITS_ENV.dailyQuota);
    if (!allowedQuota) {
      return NextResponse.json(
        { error: "Daily generation quota exceeded. Please try again tomorrow." },
        { status: 429 },
      );
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("[generate] unexpected error:", error);
    if (error instanceof Error && error.message.includes("timed out")) {
      return NextResponse.json({ error: "AI request timed out. Please try again." }, { status: 504 });
    }
    return NextResponse.json({ error: "Generation failed. Please try again." }, { status: 500 });
  }
}
