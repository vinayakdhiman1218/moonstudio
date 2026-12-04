"use client";

import { useState, useCallback } from "react";
import { Orbit } from "lucide-react";
import Link from "next/link";
import { ReleaseInputPanel } from "@/components/workspace/ReleaseInputPanel";
import { ReleaseOutput } from "@/components/workspace/ReleaseOutput";
import { useReleases } from "@/hooks/useReleases";
import type { ReleaseInput, GeneratedContent } from "@/types";

const EXAMPLE_INPUT: ReleaseInput = {
  projectName: "Neon Echoes",
  topic: "A synthwave music video about a lone rider crossing a lunar desert at midnight",
  contentType: "music_video",
  genre: "Synthwave",
  mood: "Melancholic",
  targetAudience: "18-34 electronic music fans",
  language: "English",
  creativeTone: "Cinematic",
  keywords: "synthwave, neon, lunar, retro, anime",
  artistOrStudio: "Luna Records",
  additionalInstructions: "Emphasize the contrast between the warm neon palette and the cold lunar surface.",
};

export default function WorkspacePage() {
  const { releases, loading, addRelease, updateRelease, getReleaseById } =
    useReleases();

  const [input, setInput] = useState<ReleaseInput>(EXAMPLE_INPUT);
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingReleaseId, setEditingReleaseId] = useState<string | null>(null);

  const regenerateSection = useCallback(
    async (section: keyof GeneratedContent) => {
      if (generating) return;
      setGenerating(true);
      setError(null);
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input }),
        });
        if (!res.ok) throw new Error("Regeneration failed");
        const data = await res.json();
        if (!data.success) throw new Error(data.error || "Regeneration failed");
        if (data.isSample) setIsSample(true);
        setContent((prev) => {
          if (!prev) return prev;
          return { ...prev, [section]: data.content[section] };
        });
        if (editingReleaseId) {
          const current = getReleaseById(editingReleaseId);
          if (current) {
            updateRelease(editingReleaseId, {
              ...current.content,
              [section]: data.content[section],
            }, Boolean(current.isSample || data.isSample));
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Regeneration failed");
      } finally {
        setGenerating(false);
      }
    },
    [input, generating, editingReleaseId, updateRelease, getReleaseById]
  );

  const handleGenerate = useCallback(async (formInput: ReleaseInput) => {
    setInput(formInput);
    setGenerating(true);
    setError(null);
    setContent(null);
    setEditingReleaseId(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: formInput }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Generation failed");
      }

      setContent(data.content);
      setIsSample(Boolean(data.isSample));

      const release = addRelease(formInput, data.content, Boolean(data.isSample));
      setEditingReleaseId(release.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }, [addRelease]);

  const handleUpdateContent = useCallback(
    (next: GeneratedContent) => {
      setContent(next);
      if (editingReleaseId) {
        updateRelease(editingReleaseId, next);
      }
    },
    [editingReleaseId, updateRelease]
  );

  const handleExport = useCallback(
    (format: "txt" | "md" | "json") => {
      if (!content) return;
      let blob: Blob;
      let fileName: string;
      const safeName = input.projectName.replace(/\s+/g, "_");
      if (format === "json") {
        blob = new Blob([JSON.stringify({ input, content }, null, 2)], {
          type: "application/json",
        });
        fileName = `${safeName}.json`;
      } else if (format === "md") {
        blob = new Blob([buildMarkdown(input, content)], {
          type: "text/markdown",
        });
        fileName = `${safeName}.md`;
      } else {
        blob = new Blob([buildText(input, content)], { type: "text/plain" });
        fileName = `${safeName}.txt`;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [content, input]
  );

  const handleOpenHistory = useCallback((id: string) => {
    const release = getReleaseById(id);
    if (!release) return;
    setInput(release.input);
    setContent(release.content);
    setIsSample(Boolean(release.isSample));
    setEditingReleaseId(id);
    setError(null);
    window.scrollTo({ top: 0 });
  }, [getReleaseById]);

  if (loading) return <p role="status">Loading workspace…</p>;

  return (
    <div>
      <div>
        <header className="studio-bar">
          <Link href="/" className="wordmark"><Orbit aria-hidden="true"/>MoonStudio</Link>
          <nav aria-label="Workspace"><Link href="/workspace/history">History</Link><Link href="/workspace/settings">Settings</Link></nav>
          {editingReleaseId && (
            <button
              onClick={() => {
                setEditingReleaseId(null);
                setContent(null);
                setInput(EXAMPLE_INPUT);
              }}
              className="ml-auto text-xs text-lunar/50 hover:text-ivory underline"
            >
              Clear
            </button>
          )}
        </header>

        <main className="max-w-6xl mx-auto px-6 py-8">
          <p className="slug">Production workspace</p><h1 className="studio-heading">Idea <i>Machine.</i></h1>
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 mb-6 flex items-center gap-3">
              <span className="text-red-400">{error}</span>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-xs text-red-400/70 hover:text-red-400 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 min-w-0">
              <ReleaseInputPanel
                onGenerate={handleGenerate}
                generating={generating}
                key={editingReleaseId ?? "new"}
                exampleData={input}
              />

              {content && <a className="ticket lg:hidden" href="#release-output">View release package ↓</a>}
              <div className="mt-6 rounded-lg border border-white/10 bg-midnight/30 p-4">
                <h3 className="text-xs font-semibold text-lunar/70 uppercase tracking-wider mb-3">
                  Release history
                </h3>
                <div className="space-y-2">
                  {releases.slice(0, 8).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleOpenHistory(r.id)}
                      className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm text-lunar/60 hover:bg-white/5 hover:text-ivory transition-colors text-left"
                    >
                      <span className="text-[10px] text-lunar/40">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                      <span className="truncate">{r.input.projectName}</span>
                      <span className="ml-auto text-[10px] text-lunar/40">
                        {r.input.contentType.replace(/_/g, " ")}
                      </span>
                    </button>
                  ))}
                  {releases.length === 0 && (
                    <p className="text-xs text-lunar/50 text-center py-2">
                      No releases yet
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div id="release-output" className="lg:col-span-5 min-w-0">
              {content ? (
                <ReleaseOutput
                  content={content}
                  input={input}
                  isSample={isSample}
                  onRegenerateSection={regenerateSection}
                  onUpdateContent={handleUpdateContent}
                  onExport={handleExport}
                  generating={generating}
                />
              ) : (
                <div className="packing"><span className="slug">Release package</span>
                  <h3 className="text-sm font-medium text-ivory mb-2">
                    Generate your first release
                  </h3>
                  <p className="text-xs text-lunar/50 max-w-xs">
                    Your titles, description and hashtags will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function buildText(input: ReleaseInput, content: GeneratedContent): string {
  const lines: string[] = [];
  lines.push("MOONSTUDIO RELEASE PACKAGE");
  lines.push("==========================");
  lines.push(`Project: ${input.projectName}`);
  lines.push(`Type: ${input.contentType.replace(/_/g, " ")}`);
  lines.push(`Genre: ${input.genre} | Mood: ${input.mood}`);
  lines.push(`Language: ${input.language} | Tone: ${input.creativeTone}`);
  lines.push("");
  lines.push("YOUTUBE TITLES");
  content.youtubeTitles.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  lines.push("");
  lines.push("DESCRIPTION");
  lines.push(content.longDescription);
  lines.push("");
  lines.push("TAGS");
  lines.push(content.youtubeTags.join(", "));
  lines.push("");
  lines.push("HASHTAGS");
  lines.push(content.youtubeHashtags.map((h) => `#${h}`).join(" "));
  lines.push("");
  lines.push("INSTAGRAM CAPTION");
  lines.push(content.instagramCaption);
  lines.push("");
  lines.push("SHORT-FORM CAPTION");
  lines.push(content.shortFormCaption);
  lines.push("");
  lines.push("THUMBNAIL PROMPT");
  lines.push(content.thumbnailPrompt);
  lines.push("");
  lines.push("CHECKLIST");
  content.releaseChecklist.forEach((c, i) => lines.push(`${i + 1}. [ ] ${c}`));
  return lines.join("\n");
}

function buildMarkdown(input: ReleaseInput, content: GeneratedContent): string {
  const lines: string[] = [];
  lines.push(`# ${input.projectName}`);
  lines.push("");
  lines.push(`- **Type:** ${input.contentType.replace(/_/g, " ")}`);
  lines.push(`- **Genre:** ${input.genre}`);
  lines.push(`- **Mood:** ${input.mood}`);
  lines.push(`- **Language:** ${input.language}`);
  lines.push(`- **Tone:** ${input.creativeTone}`);
  lines.push("");
  lines.push("## YouTube Titles");
  content.youtubeTitles.forEach((t) => lines.push(`- ${t}`));
  lines.push("");
  lines.push("## Description");
  lines.push(content.longDescription);
  lines.push("");
  lines.push("## Tags");
  lines.push(content.youtubeTags.join(", "));
  lines.push("");
  lines.push("## Hashtags");
  lines.push(content.youtubeHashtags.map((h) => `#${h}`).join(" "));
  lines.push("");
  lines.push("## Instagram Caption");
  lines.push(content.instagramCaption);
  lines.push("");
  lines.push("## Short-form Caption");
  lines.push(content.shortFormCaption);
  lines.push("");
  lines.push("## Thumbnail Prompt");
  lines.push(content.thumbnailPrompt);
  lines.push("");
  lines.push("## Release Checklist");
  content.releaseChecklist.forEach((c) => lines.push(`- [ ] ${c}`));
  return lines.join("\n");
}
