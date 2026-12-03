import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  listReleases,
  getRelease,
  saveRelease,
  deleteRelease,
  generateId,
  StoredRelease,
} from "./storage";

const STORAGE_KEY = "moonstudio_releases";

const makeRelease = (overrides: Partial<StoredRelease> = {}): StoredRelease => ({
  id: overrides.id ?? "rel-1",
  input: {
    projectName: "Test Project",
    topic: "A test creative brief that is long enough to pass validation",
    contentType: "music_video",
    genre: "Synthwave",
    mood: "Melancholic",
    targetAudience: "18-34 fans",
    language: "English",
    creativeTone: "Cinematic",
    keywords: "test",
  },
  content: {
    youtubeTitles: ["Title 1"],
    youtubeDescription: "A description.",
    youtubeHashtags: ["#test"],
    youtubeTags: ["tag"],
    shortDescription: "Short.",
    longDescription: "Long description.",
    instagramCaption: "IG caption.",
    shortFormCaption: "Short caption.",
    thumbnailPrompt: "A thumbnail prompt.",
    thumbnailText: ["Watch"],
    promotionalHooks: ["Hook"],
    audiencePositioning: ["Positioning"],
    releaseChecklist: ["Check item"],
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

beforeEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
});

afterEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
});

describe("listReleases", () => {
  it("returns an empty array when nothing is stored", () => {
    expect(listReleases()).toEqual([]);
  });

  it("returns saved releases", () => {
    const release = makeRelease();
    saveRelease(release);
    const releases = listReleases();
    expect(releases).toHaveLength(1);
    expect(releases[0].id).toBe("rel-1");
    expect(releases[0].input.projectName).toBe("Test Project");
  });
});

describe("saveRelease", () => {
  it("adds a new release", () => {
    const release = makeRelease({ id: "rel-a" });
    saveRelease(release);
    expect(listReleases()).toHaveLength(1);
  });

  it("updates an existing release by id", () => {
    const original = makeRelease({ id: "rel-upd" });
    saveRelease(original);
    const updated = makeRelease({
      id: "rel-upd",
      input: { ...original.input, projectName: "Renamed" },
      updatedAt: "2026-01-02T00:00:00.000Z",
    });
    saveRelease(updated);
    const releases = listReleases();
    expect(releases).toHaveLength(1);
    expect(releases[0].input.projectName).toBe("Renamed");
    expect(releases[0].updatedAt).toBe("2026-01-02T00:00:00.000Z");
  });

  it("keeps the most recent 50 releases", () => {
    for (let i = 0; i < 55; i++) {
      saveRelease(makeRelease({ id: `rel-${i}` }));
    }
    expect(listReleases()).toHaveLength(50);
    // Most recent (highest id) should be kept
    expect(listReleases()[0].id).toBe("rel-54");
  });
});

describe("getRelease", () => {
  it("returns null for unknown id", () => {
    expect(getRelease("nope")).toBeNull();
  });

  it("returns the release by id", () => {
    const release = makeRelease({ id: "rel-get" });
    saveRelease(release);
    expect(getRelease("rel-get")?.id).toBe("rel-get");
  });
});

describe("deleteRelease", () => {
  it("removes a release by id", () => {
    saveRelease(makeRelease({ id: "rel-del" }));
    saveRelease(makeRelease({ id: "rel-keep" }));
    deleteRelease("rel-del");
    const releases = listReleases();
    expect(releases).toHaveLength(1);
    expect(releases[0].id).toBe("rel-keep");
  });

  it("is a no-op for unknown id", () => {
    saveRelease(makeRelease({ id: "rel-stay" }));
    deleteRelease("rel-unknown");
    expect(listReleases()).toHaveLength(1);
  });
});

describe("generateId", () => {
  it("produces unique ids", () => {
    const ids = new Set<string>();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    expect(ids.size).toBe(100);
  });

  it("produces non-empty string ids", () => {
    const id = generateId();
    expect(typeof id).toBe("string");
    expect(id.length).toBeGreaterThan(0);
  });
});
