/**
 * Zod schemas for runtime validation of all external input.
 * Every API endpoint validates its request body against these schemas.
 */

import { z } from "zod";
import { GENERATION_LIMITS } from "@/config/app";

const contentTypeEnum = z.enum(["song", "music_video", "short_film", "anime_production"]);

export const releaseInputSchema = z.object({
  projectName: z.string().min(1, "Project name is required").max(100, "Project name too long"),
  topic: z.string().min(GENERATION_LIMITS.minBriefLength, "Topic is too short").max(GENERATION_LIMITS.maxBriefLength, "Topic is too long"),
  contentType: contentTypeEnum,
  genre: z.string().min(1, "Genre is required").max(50),
  mood: z.string().min(1, "Mood is required").max(50),
  targetAudience: z.string().min(1, "Target audience is required").max(100),
  language: z.string().min(1, "Language is required").max(20),
  creativeTone: z.string().min(1, "Creative tone is required").max(50),
  keywords: z.string().max(200, "Keywords too long").optional().default(""),
  artistOrStudio: z.string().max(100, "Artist/studio name too long").optional().default(""),
  additionalInstructions: z.string().max(1000, "Additional instructions too long").optional().default(""),
});

export type ReleaseInput = z.infer<typeof releaseInputSchema>;

export const generateRequestSchema = z.object({
  input: releaseInputSchema,
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;
