import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  createProvider,
  resolveProviderName,
  isAIConfigured,
  parseAndValidateAIOutput,
  AIOutputValidationError,
} from "./provider";
import type { ReleaseInput } from "@/lib/validation/schemas";

const input: ReleaseInput = {
  projectName: "Neon Echoes",
  topic: "A synthwave music video about a lone rider crossing a lunar desert",
  contentType: "music_video",
  genre: "Synthwave",
  mood: "Melancholic",
  targetAudience: "18-34 electronic music fans",
  language: "English",
  creativeTone: "Cinematic",
  keywords: "synthwave, neon, lunar",
  artistOrStudio: "Luna Records",
  additionalInstructions: "Emphasize neon contrast.",
};

const ENV_KEYS = [
  "AI_PROVIDER",
  "GEMINI_API_KEY",
  "GROQ_API_KEY",
  "OPENAI_API_KEY",
] as const;

let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("resolveProviderName", () => {
  it("defaults to gemini when unset", () => {
    expect(resolveProviderName()).toBe("gemini");
  });

  it("honours a valid configured provider", () => {
    process.env.AI_PROVIDER = "groq";
    expect(resolveProviderName()).toBe("groq");
  });

  it("falls back to gemini for an invalid provider", () => {
    process.env.AI_PROVIDER = "not-a-provider";
    expect(resolveProviderName()).toBe("gemini");
  });
});

describe("isAIConfigured", () => {
  it("is false when no key is present", () => {
    expect(isAIConfigured("gemini")).toBe(false);
    expect(isAIConfigured("groq")).toBe(false);
    expect(isAIConfigured("openai")).toBe(false);
  });

  it("is true when the matching key is present", () => {
    process.env.GEMINI_API_KEY = "test-key";
    expect(isAIConfigured("gemini")).toBe(true);
    expect(isAIConfigured("groq")).toBe(false);
  });
});

describe("createProvider (sample mode)", () => {
  for (const name of ["gemini", "groq", "openai"] as const) {
    it(`${name} returns clearly labeled sample content without a key`, async () => {
      const provider = createProvider(name);
      const result = await provider.generate(input);

      expect(result.isSample).toBe(true);
      expect(result.content).toBeDefined();

      const c = result.content;
      expect(c.youtubeTitles).toHaveLength(5);
      expect(c.youtubeTitles.every((t) => typeof t === "string")).toBe(true);
      expect(typeof c.youtubeDescription).toBe("string");
      expect(c.youtubeHashtags.length).toBeGreaterThan(0);
      expect(c.youtubeTags.length).toBeGreaterThan(0);
      expect(typeof c.shortDescription).toBe("string");
      expect(typeof c.longDescription).toBe("string");
      expect(typeof c.instagramCaption).toBe("string");
      expect(typeof c.shortFormCaption).toBe("string");
      expect(typeof c.thumbnailPrompt).toBe("string");
      expect(Array.isArray(c.thumbnailText)).toBe(true);
      expect(Array.isArray(c.promotionalHooks)).toBe(true);
      expect(Array.isArray(c.audiencePositioning)).toBe(true);
      expect(c.releaseChecklist.length).toBeGreaterThan(0);
    });
  }

  it("incorporates the project name into sample content", async () => {
    const result = await createProvider("gemini").generate(input);
    expect(result.content.youtubeTitles.join(" ")).toContain("Neon Echoes");
  });
});

describe("parseAndValidateAIOutput", () => {
  const validPayload = {
    youtubeTitles: [
      "Neon Echoes — Official Music Video",
      "Lunar Rider: A New Music Video",
      "Watch Neon Echoes Now",
      "Lunar Rider — Music Video Trailer",
      "Behind Neon Echoes",
    ],
    youtubeDescription: "Experience Neon Echoes, a music video about the lunar rider. Melancholic and synthwave-inspired.",
    youtubeHashtags: ["moonstudio", "creative", "music", "film", "anime", "release", "ai", "nightride"],
    youtubeTags: ["Neon Echoes", "lunar rider", "synthwave", "music video", "retrowave", "neon", "night", "rider", "echo", "desert"],
    shortDescription: "Neon Echoes: a music video about the lunar rider.",
    longDescription: "A music video titled Neon Echoes exploring the lunar rider crossing a desert.",
    instagramCaption: "✨ Introducing Neon Echoes — a new music video. Lunar vibes only. #moonstudio #creative",
    shortFormCaption: "Watch Neon Echoes — Lunar Rider.",
    thumbnailPrompt: "Cinematic thumbnail for Neon Echoes, music video, melancholic atmosphere.",
    thumbnailText: ["Neon Echoes", "Lunar Rider", "Watch Now"],
    promotionalHooks: ["Discover Neon Echoes", "Experience the rider", "A new music video", "The rider awakens", "One night. One desert."],
    audiencePositioning: ["For fans of synthwave", "For night riders", "For dreamers of the lunar desert"],
    releaseChecklist: [
      "Finalize artwork",
      "Write description",
      "Add hashtags",
      "Schedule upload",
      "Share on social",
      "Secure license",
      "Edit captions",
      "Publish",
    ],
  };

  it("accepts strictly valid AI JSON and returns typed content", () => {
    const content = parseAndValidateAIOutput(JSON.stringify(validPayload));
    expect(content.youtubeTitles).toHaveLength(5);
    expect(content.youtubeHashtags).toHaveLength(8);
  });

  it("strips markdown code fences before parsing", () => {
    const content = parseAndValidateAIOutput(`\`\`\`json\n${JSON.stringify(validPayload)}\n\`\`\``);
    expect(content.youtubeTitles).toHaveLength(5);
  });

  it("throws AIOutputValidationError on malformed JSON instead of falling back to sample", () => {
    expect(() => parseAndValidateAIOutput("not json at all")).toThrow(AIOutputValidationError);
  });

  it("throws AIOutputValidationError on JSON that fails strict schema constraints", () => {
    // Only 2 titles provided -> strict min(5) violated.
    const invalid = { ...validPayload, youtubeTitles: validPayload.youtubeTitles.slice(0, 2) };
    expect(() => parseAndValidateAIOutput(JSON.stringify(invalid))).toThrow(AIOutputValidationError);
  });

  it("throws AIOutputValidationError on truncated JSON", () => {
    const truncated = JSON.stringify(validPayload).slice(0, 40);
    expect(() => parseAndValidateAIOutput(truncated)).toThrow(AIOutputValidationError);
  });
});
