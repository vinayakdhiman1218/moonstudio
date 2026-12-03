/**
 * AI provider abstraction.
 *
 * MoonStudio integrates a real AI provider through secure server-side endpoints.
 * Supported providers: Gemini (default), Groq, OpenAI.
 *
 * Security notes:
 * - API keys are read only on the server, never exposed to the browser.
 * - If no API key is configured, a clearly labeled sample is returned.
 * - The model never receives tools, database access, or arbitrary URLs.
 * - All output is strictly schema-validated before reaching the client.
 * - System instructions are trusted/developer-owned; user creative brief is
 *   delivered separately as the user turn, never interpolated into system text.
 */

import { GeneratedContent } from "@/types";
import { ReleaseInput, generatedContentSchema } from "@/lib/validation/schemas";
import { GENERATION_LIMITS, AI_MODEL_DEFAULTS } from "@/config/app";

export type AIProviderName = "gemini" | "groq" | "openai";

export interface AIProvider {
  name: AIProviderName;
  generate(input: ReleaseInput): Promise<{ content: GeneratedContent; isSample: boolean }>;
}

export class AIOutputValidationError extends Error {
  constructor(message = "AI provider returned output that failed schema validation.") {
    super(message);
    this.name = "AIOutputValidationError";
  }
}

/**
 * Trusted developer-owned system instructions. User creative brief is passed
 * separately as the user turn (see buildUserPrompt) and is never folded into the
 * system prompt, so user input cannot alter the governing instructions.
 */
const SYSTEM_INSTRUCTIONS = [
  "You are an expert creative strategist for MoonStudio, an AI film and music production studio.",
  "Generate a complete, release-ready marketing package for the creative brief.",
  "Return ONLY valid JSON matching this exact schema. Do not include markdown code blocks, explanations, or any text outside the JSON.",
  "The JSON must contain exactly these keys:",
  '{"youtubeTitles":[5 distinct title strings, each under 60 characters],"youtubeDescription":"professional description, 2-3 paragraphs, optimized for the brief","youtubeHashtags":[8-12 relevant hashtag strings without the # symbol],"youtubeTags":[10-15 search tag strings],"shortDescription":"one paragraph under 200 characters","longDescription":"detailed description under 1000 characters","instagramCaption":"engaging Instagram caption with emojis and hashtags","shortFormCaption":"short caption for TikTok/Reels/Shorts under 150 characters","thumbnailPrompt":"detailed AI image generation prompt for a thumbnail","thumbnailText":[3 short text options for the thumbnail, each under 20 characters],"promotionalHooks":[5 hook lines for social promotion],"audiencePositioning":[3 positioning statements],"releaseChecklist":[8-10 actionable checklist items]}',
  "Requirements:",
  "- Adapt all content to the content type, genre, mood, audience, language, and tone of the brief.",
  "- Do not invent collaborators, fake release dates, or misleading SEO claims.",
  "- Do not fabricate credits.",
  "- All strings must be in the brief language.",
  "- Titles must be distinct from one another.",
  "- Output must be parseable as JSON.",
].join("\n");

function buildUserPrompt(input: ReleaseInput): string {
  const { projectName, topic, contentType, genre, mood, targetAudience, language, creativeTone, keywords, artistOrStudio, additionalInstructions } = input;
  const lines = [
    `Creative brief for: ${projectName}`,
    `Topic: ${topic}`,
    `Content type: ${contentType}`,
    `Genre: ${genre}`,
    `Mood: ${mood}`,
    `Target audience: ${targetAudience}`,
    `Language: ${language}`,
    `Creative tone: ${creativeTone}`,
    keywords ? `Keywords: ${keywords}` : "",
    artistOrStudio ? `Artist/Studio: ${artistOrStudio}` : "",
    additionalInstructions ? `Additional instructions: ${additionalInstructions}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}

/**
 * Determines the configured provider from environment variables.
 * Defaults to "gemini" when no explicit provider is set.
 */
export function resolveProviderName(): AIProviderName {
  const configured = (process.env.AI_PROVIDER as AIProviderName | undefined) ?? "gemini";
  return ["gemini", "groq", "openai"].includes(configured) ? configured : "gemini";
}

/**
 * Checks whether a real AI provider is configured.
 * When false, the service returns clearly labeled sample content instead.
 */
export function isAIConfigured(provider: AIProviderName): boolean {
  switch (provider) {
    case "gemini":
      return Boolean(process.env.GEMINI_API_KEY);
    case "groq":
      return Boolean(process.env.GROQ_API_KEY);
    case "openai":
      return Boolean(process.env.OPENAI_API_KEY);
    default:
      return false;
  }
}

/**
 * Creates the appropriate provider instance.
 */
export function createProvider(provider: AIProviderName): AIProvider {
  switch (provider) {
    case "gemini":
      return new GeminiProvider();
    case "groq":
      return new GroqProvider();
    case "openai":
      return new OpenAIProvider();
    default:
      return new GeminiProvider();
  }
}

/**
 * Executes an async operation with exponential backoff retries for retryable
 * failures (rate limits, transient server errors).
 */
async function withRetry<T>(
  operation: () => Promise<T>,
  shouldRetry: (error: unknown) => boolean,
  maxRetries: number,
  baseDelayMs: number,
): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await operation();
    } catch (error) {
      const retryable = shouldRetry(error);
      if (!retryable || attempt >= maxRetries) {
        throw error;
      }
      attempt += 1;
      const delay = Math.min(baseDelayMs * 2 ** (attempt - 1), 15_000);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

const isRetryableError = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error);
  // Retry on rate limits (429) and server-side/transient failures.
  return (
    message.includes("429") ||
    message.includes("503") ||
    message.includes("502") ||
    message.includes("500") ||
    message.includes("ECONNRESET") ||
    message.includes("ETIMEDOUT") ||
    message.includes("EAI_AGAIN")
  );
};

/* ------------------------------------------------------------------ */
/* Provider implementations                                           */
/* ------------------------------------------------------------------ */

class GeminiProvider implements AIProvider {
  readonly name: AIProviderName = "gemini";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = AI_MODEL_DEFAULTS.gemini;

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    const callGenerate = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        GENERATION_LIMITS.requestTimeoutMs,
      );
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: `${SYSTEM_INSTRUCTIONS}\n\nUser brief:\n${buildUserPrompt(input)}` },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.7,
                topP: 0.9,
                maxOutputTokens: 4096,
                responseMimeType: "application/json",
              },
            }),
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(`Gemini API error: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        return parseAndValidateAIOutput(text);
      } finally {
        clearTimeout(timeout);
      }
    };

    const content = await withRetry(callGenerate, isRetryableError, GENERATION_LIMITS.maxRetries, 1_000);
    return { content, isSample: false };
  }
}

class GroqProvider implements AIProvider {
  readonly name: AIProviderName = "groq";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.GROQ_API_KEY;
    const model = AI_MODEL_DEFAULTS.groq;

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    const callGenerate = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        GENERATION_LIMITS.requestTimeoutMs,
      );
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: SYSTEM_INSTRUCTIONS },
              { role: "user", content: buildUserPrompt(input) },
            ],
            temperature: 0.7,
            max_tokens: 4096,
            response_format: { type: "json_object" },
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Groq API error: ${response.status}`);
        }

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content ?? "";
        return parseAndValidateAIOutput(text);
      } finally {
        clearTimeout(timeout);
      }
    };

    const content = await withRetry(callGenerate, isRetryableError, GENERATION_LIMITS.maxRetries, 1_000);
    return { content, isSample: false };
  }
}

class OpenAIProvider implements AIProvider {
  readonly name: AIProviderName = "openai";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = AI_MODEL_DEFAULTS.openai;

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    const callGenerate = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        GENERATION_LIMITS.requestTimeoutMs,
      );
      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: SYSTEM_INSTRUCTIONS },
              { role: "user", content: buildUserPrompt(input) },
            ],
            temperature: 0.7,
            max_tokens: 4096,
            response_format: { type: "json_object" },
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`OpenAI API error: ${response.status}`);
        }

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content ?? "";
        return parseAndValidateAIOutput(text);
      } finally {
        clearTimeout(timeout);
      }
    };

    const content = await withRetry(callGenerate, isRetryableError, GENERATION_LIMITS.maxRetries, 1_000);
    return { content, isSample: false };
  }
}

/**
 * Parses AI output text into GeneratedContent via the strict Zod schema.
 * Throws AIOutputValidationError on malformed / truncated / invalid output.
 * Never silently substitutes sample content for real AI output.
 */
export function parseAndValidateAIOutput(text: string): GeneratedContent {
  let cleaned = text;
  if (typeof cleaned === "string") {
    cleaned = cleaned
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/gi, "")
      .trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AIOutputValidationError("AI response was not parseable as JSON.");
  }

  const result = generatedContentSchema.safeParse(parsed);
  if (!result.success) {
    throw new AIOutputValidationError(
      `AI output failed strict schema validation: ${result.error.message}`,
    );
  }

  const data = result.data;
  return {
    youtubeTitles: data.youtubeTitles,
    youtubeDescription: data.youtubeDescription,
    youtubeHashtags: data.youtubeHashtags,
    youtubeTags: data.youtubeTags,
    shortDescription: data.shortDescription,
    longDescription: data.longDescription,
    instagramCaption: data.instagramCaption,
    shortFormCaption: data.shortFormCaption,
    thumbnailPrompt: data.thumbnailPrompt,
    thumbnailText: data.thumbnailText,
    promotionalHooks: data.promotionalHooks,
    audiencePositioning: data.audiencePositioning,
    releaseChecklist: data.releaseChecklist,
  };
}

/**
 * Builds clearly-labeled sample content when no AI provider is configured.
 * This is NEVER presented as live AI output.
 */
function buildSampleContent(input: ReleaseInput): GeneratedContent {
  const { projectName, topic, contentType } = input;
  const typeLabel = contentType.replace(/_/g, " ");

  return {
    youtubeTitles: [
      `${projectName} — Official ${typeLabel}`,
      `${topic}: A New ${typeLabel}`,
      `Watch ${projectName} Now`,
      `${topic} — ${typeLabel} Trailer`,
      `Behind ${projectName}`,
    ],
    youtubeDescription: `Experience "${projectName}", a ${typeLabel} about ${topic}. ${input.mood} and ${input.genre}-inspired, created for ${input.targetAudience}.`,
    youtubeHashtags: ["moonstudio", "creative", typeLabel, "music", "film", "anime", "release", "ai"],
    youtubeTags: [projectName, topic, typeLabel, input.genre, input.mood],
    shortDescription: `${projectName}: a ${typeLabel} about ${topic}.`,
    longDescription: `A ${typeLabel} titled "${projectName}" exploring ${topic}. Crafted with ${input.creativeTone} tone for ${input.targetAudience}.`,
    instagramCaption: `✨ Introducing "${projectName}" — a new ${typeLabel} about ${topic}. ${input.mood} vibes only. #moonstudio #creative`,
    shortFormCaption: `Watch "${projectName}" — ${topic}.`,
    thumbnailPrompt: `Cinematic thumbnail for "${projectName}", ${typeLabel}, ${input.mood} atmosphere, ${input.genre} style, high quality`,
    thumbnailText: [projectName, topic, "Watch Now"],
    promotionalHooks: [`Discover "${projectName}"`, `Experience ${topic}`, `A new ${typeLabel}`],
    audiencePositioning: [`For fans of ${input.genre}`, `For ${input.targetAudience}`],
    releaseChecklist: ["Finalize artwork", "Write description", "Add hashtags", "Schedule upload", "Share on social"],
  };
}
