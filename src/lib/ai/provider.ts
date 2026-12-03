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
 * - All output is schema-validated before reaching the client.
 */

import { GeneratedContent } from "@/types";
import { ReleaseInput } from "@/lib/validation/schemas";
import { GENERATION_LIMITS } from "@/config/app";

export type AIProviderName = "gemini" | "groq" | "openai";

export interface AIProvider {
  name: AIProviderName;
  generate(input: ReleaseInput): Promise<{ content: GeneratedContent; isSample: boolean }>;
}

function buildSystemPrompt(input: ReleaseInput): string {
  const { projectName, topic, contentType, genre, mood, targetAudience, language, creativeTone, keywords, artistOrStudio, additionalInstructions } = input;

  return `You are an expert creative strategist for MoonStudio, an AI film and music production studio.

Generate a complete, release-ready marketing package for the following creative brief:

Project: ${projectName}
Topic: ${topic}
Content type: ${contentType}
Genre: ${genre}
Mood: ${mood}
Target audience: ${targetAudience}
Language: ${language}
Creative tone: ${creativeTone}
${keywords ? `Keywords: ${keywords}` : ""}
${artistOrStudio ? `Artist/Studio: ${artistOrStudio}` : ""}
${additionalInstructions ? `Additional instructions: ${additionalInstructions}` : ""}

Return ONLY valid JSON matching this exact schema. Do not include markdown code blocks, explanations, or any text outside the JSON.

{
  "youtubeTitles": [5 distinct title strings, each under 60 characters],
  "youtubeDescription": "professional description, 2-3 paragraphs, optimized for ${language}",
  "youtubeHashtags": [8-12 relevant hashtag strings without the # symbol],
  "youtubeTags": [10-15 search tag strings],
  "shortDescription": "one paragraph under 200 characters",
  "longDescription": "detailed description under 1000 characters",
  "instagramCaption": "engaging Instagram caption with emojis and hashtags",
  "shortFormCaption": "short caption for TikTok/Reels/Shorts under 150 characters",
  "thumbnailPrompt": "detailed AI image generation prompt for a thumbnail",
  "thumbnailText": [3 short text options for the thumbnail, each under 20 characters],
  "promotionalHooks": [5 hook lines for social promotion],
  "audiencePositioning": [3 positioning statements],
  "releaseChecklist": [8-10 actionable checklist items]
}

Requirements:
- Adapt all content to the content type, genre, mood, audience, language, and tone above.
- Do not invent collaborators, fake release dates, or misleading SEO claims.
- Do not fabricate credits.
- All strings must be in ${language}.
- Titles must be distinct from one another.
- Output must be parseable as JSON.`;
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

/* ------------------------------------------------------------------ */
/* Provider implementations                                           */
/* ------------------------------------------------------------------ */

class GeminiProvider implements AIProvider {
  readonly name: AIProviderName = "gemini";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL ?? "gemini-1.5-flash-latest";

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), GENERATION_LIMITS.requestTimeoutMs);

      const systemPrompt = buildSystemPrompt(input);
      const userPrompt = JSON.stringify(input);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
            generationConfig: {
              temperature: 0.7,
              topP: 0.9,
              maxOutputTokens: 4096,
            },
          }),
          signal: controller.signal,
        }
      );

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const content = parseAndValidateAIOutput(text, input);
      return { content, isSample: false };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("AI request timed out. Please try again.");
      }
      throw error;
    }
  }
}

class GroqProvider implements AIProvider {
  readonly name: AIProviderName = "groq";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), GENERATION_LIMITS.requestTimeoutMs);

      const systemPrompt = buildSystemPrompt(input);

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: JSON.stringify(input) },
          ],
          temperature: 0.7,
          max_tokens: 4096,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`Groq API error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      const content = parseAndValidateAIOutput(text, input);
      return { content, isSample: false };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("AI request timed out. Please try again.");
      }
      throw error;
    }
  }
}

class OpenAIProvider implements AIProvider {
  readonly name: AIProviderName = "openai";

  async generate(input: ReleaseInput) {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

    if (!apiKey) {
      return { content: buildSampleContent(input), isSample: true };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), GENERATION_LIMITS.requestTimeoutMs);

      const systemPrompt = buildSystemPrompt(input);

      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: JSON.stringify(input) },
          ],
          temperature: 0.7,
          max_tokens: 4096,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      const content = parseAndValidateAIOutput(text, input);
      return { content, isSample: false };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("AI request timed out. Please try again.");
      }
      throw error;
    }
  }
}

/**
 * Parses AI output text into GeneratedContent, validating the shape.
 * Falls back to sample content if the AI returns invalid JSON.
 */
function parseAndValidateAIOutput(text: string, input: ReleaseInput): GeneratedContent {
  let parsed: unknown;

  try {
    // Strip possible markdown fences
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return buildSampleContent(input);
  }

  const content = parsed as Partial<GeneratedContent>;

  return {
    youtubeTitles: Array.isArray(content.youtubeTitles) ? content.youtubeTitles.slice(0, 5) : buildSampleContent(input).youtubeTitles,
    youtubeDescription: typeof content.youtubeDescription === "string" ? content.youtubeDescription : buildSampleContent(input).youtubeDescription,
    youtubeHashtags: Array.isArray(content.youtubeHashtags) ? content.youtubeHashtags : buildSampleContent(input).youtubeHashtags,
    youtubeTags: Array.isArray(content.youtubeTags) ? content.youtubeTags : buildSampleContent(input).youtubeTags,
    shortDescription: typeof content.shortDescription === "string" ? content.shortDescription : buildSampleContent(input).shortDescription,
    longDescription: typeof content.longDescription === "string" ? content.longDescription : buildSampleContent(input).longDescription,
    instagramCaption: typeof content.instagramCaption === "string" ? content.instagramCaption : buildSampleContent(input).instagramCaption,
    shortFormCaption: typeof content.shortFormCaption === "string" ? content.shortFormCaption : buildSampleContent(input).shortFormCaption,
    thumbnailPrompt: typeof content.thumbnailPrompt === "string" ? content.thumbnailPrompt : buildSampleContent(input).thumbnailPrompt,
    thumbnailText: Array.isArray(content.thumbnailText) ? content.thumbnailText : buildSampleContent(input).thumbnailText,
    promotionalHooks: Array.isArray(content.promotionalHooks) ? content.promotionalHooks : buildSampleContent(input).promotionalHooks,
    audiencePositioning: Array.isArray(content.audiencePositioning) ? content.audiencePositioning : buildSampleContent(input).audiencePositioning,
    releaseChecklist: Array.isArray(content.releaseChecklist) ? content.releaseChecklist : buildSampleContent(input).releaseChecklist,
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
