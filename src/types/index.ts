/**
 * Core domain types for MoonStudio.
 */

export type ContentType = "song" | "music_video" | "short_film" | "anime_production";

export interface ReleaseInput {
  projectName: string;
  topic: string;
  contentType: ContentType;
  genre: string;
  mood: string;
  targetAudience: string;
  language: string;
  creativeTone: string;
  keywords: string;
  artistOrStudio?: string;
  additionalInstructions?: string;
}

export interface GeneratedContent {
  youtubeTitles: string[];
  youtubeDescription: string;
  youtubeHashtags: string[];
  youtubeTags: string[];
  shortDescription: string;
  longDescription: string;
  instagramCaption: string;
  shortFormCaption: string;
  thumbnailPrompt: string;
  thumbnailText: string[];
  promotionalHooks: string[];
  audiencePositioning: string[];
  releaseChecklist: string[];
}

export interface Release {
  id: string;
  input: ReleaseInput;
  content: GeneratedContent;
  createdAt: string;
  updatedAt: string;
}

export interface GenerationResult {
  success: boolean;
  content?: GeneratedContent;
  error?: string;
  isSample?: boolean;
}

export interface RateLimitInfo {
  remaining: number;
  resetAt: number;
  limited: boolean;
}
