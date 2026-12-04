"use client";

import { useState, useCallback } from "react";
import {
  Copy,
  Check,
  Edit2,
  RefreshCw,
  FileText,
  Download,
  Play,
  Maximize,
} from "lucide-react";
import { Button, Badge, Card, CardContent } from "@/components/ui";
import type { GeneratedContent, ReleaseInput } from "@/types";

const SECTIONS: Array<{
  key: keyof GeneratedContent;
  label: string;
  icon: React.ElementType;
}> = [
  { key: "youtubeTitles", label: "YouTube Titles", icon: Play },
  { key: "youtubeDescription", label: "YouTube Description", icon: FileText },
  { key: "youtubeHashtags", label: "YouTube Hashtags", icon: Maximize },
  { key: "youtubeTags", label: "YouTube Tags", icon: Maximize },
  { key: "shortDescription", label: "Short Description", icon: FileText },
  { key: "longDescription", label: "Long Description", icon: FileText },
  { key: "instagramCaption", label: "Instagram Caption", icon: Maximize },
  { key: "shortFormCaption", label: "Short-form Caption", icon: Play },
  { key: "thumbnailPrompt", label: "Thumbnail Prompt", icon: Maximize },
  { key: "thumbnailText", label: "Thumbnail Text", icon: Maximize },
  { key: "promotionalHooks", label: "Promotional Hooks", icon: Maximize },
  { key: "audiencePositioning", label: "Audience Positioning", icon: Maximize },
  { key: "releaseChecklist", label: "Release Checklist", icon: Check },
];

interface ReleaseOutputProps {
  content: GeneratedContent;
  input: ReleaseInput;
  isSample: boolean;
  onRegenerateSection: (section: keyof GeneratedContent) => void;
  onUpdateContent: (content: GeneratedContent) => void;
  onExport: (format: "txt" | "md" | "json") => void;
  generating: boolean;
}

export function ReleaseOutput({
  content,
  input,
  isSample,
  onRegenerateSection,
  onUpdateContent,
  onExport,
  generating,
}: ReleaseOutputProps) {
  const edited = content;
  const [copied, setCopied] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<keyof GeneratedContent | null>(
    null
  );
  const [editValue, setEditValue] = useState("");

  const copyToClipboard = useCallback(async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }, []);

  const copySection = useCallback(
    (key: keyof GeneratedContent) => {
      const value = edited[key];
      const text = Array.isArray(value) ? value.join("\n") : value;
      copyToClipboard(text, key);
    },
    [edited, copyToClipboard]
  );

  const copyPackage = useCallback(() => {
    const packageText = buildPackageText(edited, input);
    copyToClipboard(packageText, "package");
  }, [edited, input, copyToClipboard]);

  const startEdit = useCallback((key: keyof GeneratedContent) => {
    const value = edited[key];
    setEditingKey(key);
    setEditValue(Array.isArray(value) ? value.join("\n") : value);
  }, [edited]);

  const saveEdit = useCallback(() => {
    if (!editingKey) return;
    const next: GeneratedContent = { ...edited };
    const lines = editValue
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const value = edited[editingKey] instanceof Array ? lines : editValue;
    // editingKey narrows at runtime via instanceof above, so a Record cast
    // avoids the TS indexed-access intersection quirk on GeneratedContent.
    (next as unknown as Record<string, string | string[]>)[editingKey] = value;
    onUpdateContent(next);
    setEditingKey(null);
  }, [edited, editingKey, editValue, onUpdateContent]);

  const regenerateSection = useCallback(
    (key: keyof GeneratedContent) => {
      setEditingKey(null);
      onRegenerateSection(key);
    },
    [onRegenerateSection]
  );

  const isArray = (key: keyof GeneratedContent) =>
    edited[key] instanceof Array;

  const fieldValue = (key: keyof GeneratedContent) => {
    const v = edited[key];
    return Array.isArray(v) ? v.join("\n") : v;
  };

  return (
    <div className="space-y-6">
      {isSample && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <span className="flex items-center gap-2 text-amber-400 font-medium">
            Sample preview
          </span>
          <span className="ml-2 text-amber-300/80">
            No AI provider configured — this is a labeled sample, not live AI output.
          </span>
        </div>
      )}

      <div className="grid gap-4">
        {SECTIONS.map((section) => {
          const key = section.key;
          const isEditing = editingKey === key;
          const value = fieldValue(key);
          const charCount = value.length;

          return (
            <Card
              key={key}
              className="rounded-lg border border-white/10 bg-midnight/40 hover:border-white/20 transition-colors flex flex-col"
            >
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <section.icon
                    className={`w-4 h-4 ${isArray(key) ? "text-violet" : "text-lunar/50"}`}
                  />
                  <h3 className="text-xs font-semibold text-lunar/70 uppercase tracking-wider">
                    {section.label}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-lunar/40">{charCount}</span>
                  {isEditing ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={saveEdit}
                      className="h-8 px-2"
                    >
                      Done
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Copy ${section.label}`}
                        onClick={() => copySection(key)}
                        className="h-8 px-2"
                        disabled={generating}
                      >
                        {copied === key ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Edit ${section.label}`}
                        onClick={() => startEdit(key)}
                        className="h-8 px-2"
                        disabled={generating}
                      >
                        <Edit2 className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Regenerate ${section.label}`}
                        onClick={() => regenerateSection(key)}
                        className="h-8 px-2"
                        disabled={generating}
                      >
                        <RefreshCw className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <CardContent className="p-4 pt-2 flex-1">
                {isEditing ? (
                  <textarea
                    aria-label={`Edit ${section.label} text`}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full h-24 resize-none border-none bg-transparent text-ivory text-sm leading-relaxed focus:outline-none placeholder-text-lunar/40"
                    placeholder={isArray(key) ? "Enter one item per line" : ""}
                    spellCheck={false}
                  />
                ) : (
                  <div className="text-sm text-lunar/60 leading-relaxed whitespace-pre-wrap break-words">
                    {isArray(key)
                      ? (edited[key] as string[]).map(
                          (item, i) => (
                            <div key={i} className="mb-2 last:mb-0">
                              <span className="text-lunar/40">{i + 1}.</span>{" "}
                              {item}
                            </div>
                          )
                        )
                      : value}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6">
        <div className="flex items-center gap-3 text-xs text-lunar/50">
          <span>Content type:</span>
          <Badge>{input.contentType.replace(/_/g, " ")}</Badge>
          <span>•</span>
          <span>Language: {input.language}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => onExport("txt")} disabled={generating}>
            <FileText className="w-4 h-4 mr-2" /> Export TXT
          </Button>
          <Button variant="outline" onClick={() => onExport("md")} disabled={generating}>
            <FileText className="w-4 h-4 mr-2" /> Export Markdown
          </Button>
          <Button variant="outline" onClick={() => onExport("json")} disabled={generating}>
            <Download className="w-4 h-4 mr-2" /> Export JSON
          </Button>
          <Button onClick={copyPackage} disabled={generating}>
            {copied === "package" ? (
              <Check className="w-4 h-4 mr-2" />
            ) : (
              <Copy className="w-4 h-4 mr-2" />
            )}
            Copy Package
          </Button>
        </div>
      </div>

      <Card padded className="border border-blue/20 bg-blue/5">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs font-semibold text-blue uppercase tracking-wider">
            Preview
          </span>
          <span className="w-2 h-2 rounded-full bg-blue animate-pulse" />
          <span className="text-xs text-blue/70">
            YouTube preview — not a published video
          </span>
        </div>
        <div className="rounded-lg border border-white/10 bg-obsidian p-4 max-w-2xl">
          <div className="flex gap-3 mb-3">
            <div className="w-24 h-18 rounded bg-midnight flex items-center justify-center text-lunar/40 text-xs">
              Thumbnail
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-ivory truncate">
                  {edited.youtubeTitles[0] || edited.youtubeTitles.join("")}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-lunar/50">MoonStudio</span>
              </div>
              <p className="text-[11px] text-lunar/50 mt-1 line-clamp-2">
                {edited.shortDescription}
              </p>
            </div>
          </div>
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="text-[11px] text-lunar/60">
              {edited.youtubeDescription.slice(0, 150)}…
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function buildPackageText(
  content: GeneratedContent,
  input: ReleaseInput
): string {
  const lines: string[] = [];
  lines.push(`# ${input.projectName}`);
  lines.push(`Content type: ${input.contentType.replace(/_/g, " ")}`);
  lines.push(`Genre: ${input.genre} | Mood: ${input.mood}`);
  lines.push(`Language: ${input.language} | Tone: ${input.creativeTone}`);
  lines.push("");
  lines.push("## YouTube Titles");
  content.youtubeTitles.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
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
  content.releaseChecklist.forEach((c, i) => lines.push(`${i + 1}. [ ] ${c}`));
  return lines.join("\n");
}
