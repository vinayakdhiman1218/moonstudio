"use client";

import { useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import {
  Button,
  Input,
  Textarea,
  Card,
} from "@/components/ui";
import { CONTENT_TYPES } from "@/config/app";
import type { ReleaseInput } from "@/types";

interface ReleaseInputPanelProps {
  onGenerate: (input: ReleaseInput) => void;
  generating: boolean;
  exampleData: ReleaseInput;
}

export function ReleaseInputPanel({
  onGenerate,
  generating,
  exampleData,
}: ReleaseInputPanelProps) {
  const [form, setForm] = useState<ReleaseInput>(exampleData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLoadExample = () => {
    setForm(exampleData);
    setErrors({});
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.projectName.trim()) next.projectName = "Project name is required";
    if (!form.topic.trim()) next.topic = "Topic is required";
    if (!form.genre.trim()) next.genre = "Genre is required";
    if (!form.mood.trim()) next.mood = "Mood is required";
    if (!form.targetAudience.trim())
      next.targetAudience = "Target audience is required";
    if (!form.language.trim()) next.language = "Language is required";
    if (!form.creativeTone.trim()) next.creativeTone = "Creative tone is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    if (!validate()) return;
    onGenerate(form);
  };

  return (
    <Card padded>
      <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-6 mb-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-ivory mb-2">
            Creative brief
          </h2>
          <p className="text-sm text-lunar/60">
            Describe your creative project to generate a release-ready
            marketing package.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleLoadExample}
            disabled={generating}
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Load Example
          </Button>
          <Button
            type="submit"
            form="release-form"
            size="sm"
            disabled={generating}
            className="w-auto"
          >
            {generating ? "Generating…" : "Generate Release"}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      <form id="release-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <div className="lg:col-span-2">
            <Input
              id="projectName"
              label="Project name"
              value={form.projectName}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
              error={errors.projectName}
              placeholder="e.g. Neon Echoes"
            />
          </div>
          <div>
            <Input
              id="topic"
              label="Song or film topic"
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              error={errors.topic}
              placeholder="What is this about?"
            />
          </div>
          <div className="lg:col-span-2">
            <select
              id="contentType"
              value={form.contentType}
              onChange={(e) =>
                setForm({
                  ...form,
                  contentType: e.target.value as ReleaseInput["contentType"],
                })
              }
              className="w-full h-11 rounded-md border border-white/10 bg-midnight/30 px-4 py-2 text-sm text-ivory placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-violet"
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct.value} value={ct.value}>
                  {ct.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <Input
            id="genre"
            label="Genre"
            value={form.genre}
            onChange={(e) => setForm({ ...form, genre: e.target.value })}
            error={errors.genre}
            placeholder="e.g. Synthwave"
          />
          <Input
            id="mood"
            label="Mood"
            value={form.mood}
            onChange={(e) => setForm({ ...form, mood: e.target.value })}
            error={errors.mood}
            placeholder="e.g. Melancholic"
          />
          <Input
            id="targetAudience"
            label="Target audience"
            value={form.targetAudience}
            onChange={(e) =>
              setForm({ ...form, targetAudience: e.target.value })
            }
            error={errors.targetAudience}
            placeholder="e.g. 18-34 anime fans"
          />
          <Input
            id="language"
            label="Language"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
            error={errors.language}
            placeholder="e.g. English"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <Input
            id="creativeTone"
            label="Creative tone"
            value={form.creativeTone}
            onChange={(e) => setForm({ ...form, creativeTone: e.target.value })}
            error={errors.creativeTone}
            placeholder="e.g. Cinematic"
          />
          <Input
            id="keywords"
            label="Keywords (comma-separated)"
            value={form.keywords}
            onChange={(e) => setForm({ ...form, keywords: e.target.value })}
            placeholder="e.g. neon, cyberpunk, synth"
          />
          <Input
            id="artistOrStudio"
            label="Artist or studio (optional)"
            value={form.artistOrStudio ?? ""}
            onChange={(e) =>
              setForm({ ...form, artistOrStudio: e.target.value })
            }
            placeholder="e.g. Luna Records"
          />
          <div className="lg:col-span-2">
            <Textarea
              id="additionalInstructions"
              label="Additional instructions (optional)"
              value={form.additionalInstructions ?? ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  additionalInstructions: e.target.value,
                })
              }
              placeholder="Any specific creative direction…"
            />
          </div>
        </div>

        {Object.values(errors).length > 0 && (
          <div className="p-4 rounded-md border border-red-500/30 bg-red-500/5 text-red-400 text-sm">
            Please fix the highlighted fields before generating.
          </div>
        )}
      </form>
    </Card>
  );
}
