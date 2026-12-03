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

export const CONTENT_TYPES = [
  { value: "song", label: "Song" },
  { value: "music_video", label: "Music Video" },
  { value: "short_film", label: "Short Film" },
  { value: "anime_production", label: "Anime Production" },
] as const;

export const AI_PROVIDERS = ["gemini", "groq", "openai"] as const;

export type ContentType = (typeof CONTENT_TYPES)[number]["value"];
export type AIProvider = (typeof AI_PROVIDERS)[number];
