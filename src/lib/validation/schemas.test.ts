import { describe, it, expect } from "vitest";
import { releaseInputSchema, generateRequestSchema } from "./schemas";

const validBase = {
  projectName: "Neon Echoes",
  topic: "A synthwave music video about a lone rider crossing a lunar desert at midnight",
  contentType: "music_video" as const,
  genre: "Synthwave",
  mood: "Melancholic",
  targetAudience: "18-34 electronic music fans",
  language: "English",
  creativeTone: "Cinematic",
  keywords: "synthwave, neon, lunar",
  artistOrStudio: "Luna Records",
  additionalInstructions: "Emphasize neon contrast.",
};

describe("releaseInputSchema", () => {
  it("accepts a fully valid release input", () => {
    const result = releaseInputSchema.safeParse(validBase);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.projectName).toBe("Neon Echoes");
      expect(result.data.contentType).toBe("music_video");
      expect(result.data.keywords).toBe("synthwave, neon, lunar");
    }
  });

  it("applies defaults for optional fields", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      keywords: undefined,
      artistOrStudio: undefined,
      additionalInstructions: undefined,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.keywords).toBe("");
      expect(result.data.artistOrStudio).toBe("");
      expect(result.data.additionalInstructions).toBe("");
    }
  });

  it("rejects missing required fields", () => {
    const result = releaseInputSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = Object.keys(result.error.flatten().fieldErrors);
      expect(fields).toContain("projectName");
      expect(fields).toContain("topic");
      expect(fields).toContain("genre");
      expect(fields).toContain("mood");
      expect(fields).toContain("targetAudience");
      expect(fields).toContain("language");
      expect(fields).toContain("creativeTone");
    }
  });

  it("rejects topic that is too short", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      topic: "too short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects topic that is too long", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      topic: "x".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("rejects project name that is too long", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      projectName: "x".repeat(101),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid content type", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      contentType: "podcast" as never,
    });
    expect(result.success).toBe(false);
  });

  it("accepts all four content types", () => {
    for (const ct of ["song", "music_video", "short_film", "anime_production"]) {
      const result = releaseInputSchema.safeParse({
        ...validBase,
        contentType: ct,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects fields exceeding their max lengths", () => {
    const result = releaseInputSchema.safeParse({
      ...validBase,
      genre: "x".repeat(51),
    });
    expect(result.success).toBe(false);
  });
});

describe("generateRequestSchema", () => {
  it("wraps a valid release input", () => {
    const result = generateRequestSchema.safeParse({
      input: { ...validBase, contentType: "song" },
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing input", () => {
    const result = generateRequestSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("rejects invalid input", () => {
    const result = generateRequestSchema.safeParse({ input: {} });
    expect(result.success).toBe(false);
  });
});
