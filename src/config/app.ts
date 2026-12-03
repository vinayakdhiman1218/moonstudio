/**
 * Central application configuration.
 * All magic numbers and limits live here so they can be tuned in one place.
 */

export const APP_CONFIG = {
  name: "MoonStudio",
  tagline: "From Creative Vision to Release.",
  supportingText: "A creative workspace for the next generation of film and music.",
} as const;

export const GENERATION_LIMITS = {
  // Maximum input characters for the creative brief
  maxBriefLength: 2000,
  // Minimum input characters required
  minBriefLength: 10,
  // Maximum number of concurrent generation requests per user
  maxConcurrentRequests: 1,
  // Default daily generation quota per user (free tier)
  defaultDailyQuota: 10,
  // Request timeout in milliseconds
  requestTimeoutMs: 30000,
  // Maximum retries with exponential backoff
  maxRetries: 2,
} as const;

// AI provider model defaults (verified current as of Dec 2026)
export const AI_MODEL_DEFAULTS = {
  gemini: process.env.GEMINI_MODEL ?? "gemini-3.8-flash",
  groq: process.env.GROQ_MODEL ?? "llama-3.1-8b-instant",
  openai: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
} as const;

// Server-side generation limits (configurable via env for growth; prototype
// uses sane defaults). Used by the API route for rate limiting, concurrency and
// daily spending control.
export const GENERATION_LIMITS_ENV = {
  // Per-IP generation limit (requests per window)
  perIpLimit: Number(process.env.GENERATION_RATE_LIMIT_PER_IP ?? 20),
  // Per-user generation limit (requests per window) — user id when available,
  // otherwise falls back to the per-IP bucket.
  perUserLimit: Number(process.env.GENERATION_RATE_LIMIT_PER_USER ?? 20),
  // Global generation limit across all clients (requests per window)
  globalLimit: Number(process.env.GENERATION_RATE_LIMIT_GLOBAL ?? 60),
  // Concurrency: max simultaneous in-flight generations
  maxConcurrent: Number(process.env.GENERATION_MAX_CONCURRENT ?? 1),
  // Daily spending cap (requests per day) for the free tier
  dailyQuota: Number(process.env.GENERATION_DAILY_QUOTA ?? 10),
} as const;

export const CONTENT_TYPES = [
  { value: "song", label: "Song" },
  { value: "music_video", label: "Music Video" },
  { value: "short_film", label: "Short Film" },
  { value: "anime_production", label: "Anime Production" },
] as const;

export const AI_PROVIDERS = ["gemini", "groq", "openai"] as const;

export type ContentType = (typeof CONTENT_TYPES)[number]["value"];
export type AIProvider = (typeof AI_PROVIDERS)[number];
