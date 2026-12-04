"use client";

import { useState, useCallback, useEffect } from "react";
import {
  ArrowLeft,
  Save,
  Trash2,
  ShieldCheck,
  Database,
  Settings as SettingsIcon,
  Smartphone,
  Globe,
  Info,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { resolveProviderName, isAIConfigured } from "@/lib/ai/provider";
import { AI_PROVIDERS } from "@/config/app";
import { useReleases } from "@/hooks/useReleases";

const STORAGE_PREF_KEY = "moonstudio_settings";

interface AppSettings {
  providerPreference: "gemini" | "groq" | "openai";
  language: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  providerPreference: "gemini",
  language: "English",
};

export default function SettingsPage() {
  const { releases, loading } = useReleases();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [providerStatus, setProviderStatus] = useState<Map<string, boolean>>(
    new Map()
  );

  const configuredProvider = resolveProviderName();

  // Load settings from localStorage and check provider config on mount.
  // localStorage/env checks are browser-only, so this intentionally sets state
  // in an effect (cannot run during SSR).
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(STORAGE_PREF_KEY);
      if (raw) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSettings(JSON.parse(raw));
      }
    } catch {
      // ignore malformed stored settings
    }

    // Check which providers have keys configured (server-rendered env values)
    const status = new Map<"gemini" | "groq" | "openai", boolean>();
    AI_PROVIDERS.forEach((p: "gemini" | "groq" | "openai") => {
      status.set(p, isAIConfigured(p));
    });
    setProviderStatus(status);
  }, []);

  const saveSettings = useCallback(() => {
    setSaving(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_PREF_KEY, JSON.stringify(settings));
      }
    } finally {
      setSaving(false);
    }
  }, [settings]);

  const clearAllReleases = useCallback(() => {
    if (!window.confirm("This will delete all saved releases. This cannot be undone.")) {
      return;
    }
    setClearing(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("moonstudio_releases");
      }
      // Force a reload so useReleases picks up the empty state
      window.location.reload();
    } finally {
      setClearing(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-lunar/50">
        Loading settings…
      </div>
    );
  }

  const releaseCount = releases.length;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto bg-obsidian">
        <header className="sticky top-0 z-20 bg-obsidian/80 backdrop-blur border-b border-white/10 px-6 py-4 flex items-center gap-3">
          <Link
            aria-label="Back to Idea Machine" href="/workspace"
            className="text-lunar/60 hover:text-ivory transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-display font-semibold text-ivory">Settings</h1>
        </header>

        <main className="max-w-3xl mx-auto px-6 py-8">
          <p className="text-sm text-lunar/60 mb-8">
            Configure MoonStudio preferences and manage your release data.
          </p>

          {/* AI Provider section */}
          <Card className="rounded-lg border border-white/10 bg-midnight/30">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <ShieldCheck className="w-5 h-5 text-violet" />
                <h2 className="font-semibold text-ivory">AI Provider</h2>
              </div>
              <p className="text-sm text-lunar/60 mb-6">
                MoonStudio generates release copy through a secure server-side
                AI provider. The active provider is set by your server environment
                variables; the preference below is stored locally for your
                reference.
              </p>
              <div className="space-y-3">
                {AI_PROVIDERS.map((provider: "gemini" | "groq" | "openai") => {
                  const configured = providerStatus.get(provider) ?? false;
                  const active = provider === configuredProvider;
                  return (
                    <div
                      key={provider}
                      className={`flex items-center gap-3 px-4 py-3 rounded-md border transition-colors ${
                        active
                          ? "border-violet/50 bg-violet/5"
                          : "border-white/10 hover:border-white/20"
                      }`}
                    >
                      <div className="w-8 h-8 rounded flex items-center justify-center text-xs font-medium">
                        {configured ? (
                          <span className="text-green-400">✓</span>
                        ) : (
                          <span className="text-lunar/40">-</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium ${
                            active ? "text-ivory" : "text-lunar/60"
                          }`}>
                            {provider.charAt(0).toUpperCase() + provider.slice(1)}
                          </span>
                          {active && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet/20 text-violet">
                              active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px]">
                          {configured
                            ? "API key configured — live generation enabled"
                            : "No API key — returns labeled sample preview"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
              {configuredProvider && !providerStatus.get(configuredProvider) && (
                <div className="mt-4 p-3 rounded-md border border-amber-500/30 bg-amber-500/5 text-sm text-amber-300">
                  <span className="flex items-center gap-2">
                    <Info className="w-4 h-4" />
                    Add <code className="text-amber-300">{configuredProvider.toUpperCase()}_API_KEY</code>
                    to your server <code>.env</code> to enable live AI generation.
                  </span>
                </div>
              )}
            </div>
          </Card>

          {/* Release storage section */}
          <Card className="rounded-lg border border-white/10 bg-midnight/30 mt-6">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <Database className="w-5 h-5 text-violet" />
                <h2 className="font-semibold text-ivory">Release Storage</h2>
              </div>
              <p className="text-sm text-lunar/60 mb-6">
                Releases are saved to localStorage on your device. This data is
                private to you and is not sent to any server.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="p-4 rounded-lg border border-white/10 bg-midnight/20">
                  <div className="text-2xl font-display font-semibold text-ivory">
                    {releaseCount}
                  </div>
                  <div className="text-[11px] text-lunar/50 mt-1">
                    saved release{releaseCount !== 1 ? "s" : ""}
                  </div>
                </div>
                <div className="p-4 rounded-lg border border-white/10 bg-midnight/20">
                  <div className="text-2xl font-display font-semibold text-ivory">
                    50
                  </div>
                  <div className="text-[11px] text-lunar/50 mt-1">
                    max releases kept
                  </div>
                </div>
                <div className="p-4 rounded-lg border border-white/10 bg-midnight/20">
                  <div className="text-2xl font-display font-semibold text-ivory">
                    local
                  </div>
                  <div className="text-[11px] text-lunar/50 mt-1">
                    device-only storage
                  </div>
                </div>
              </div>
              <Button
                onClick={clearAllReleases}
                disabled={clearing || releaseCount === 0}
                variant="destructive"
                className="w-full"
              >
                {clearing ? (
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 animate-spin" />
                    Clearing…
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    Clear All Releases
                  </div>
                )}
              </Button>
              {releaseCount === 0 && (
                <p className="mt-3 text-[11px] text-lunar/50">
                  No saved releases to clear.
                </p>
              )}
            </div>
          </Card>

          {/* App preferences section */}
          <Card className="rounded-lg border border-white/10 bg-midnight/30 mt-6">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <SettingsIcon className="w-5 h-5 text-violet" />
                <h2 className="font-semibold text-ivory">Preferences</h2>
              </div>
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-ivory">
                      Preferred provider
                    </h3>
                    <p className="text-[11px] text-lunar/50">
                      Stored locally; reference for your workflow.
                    </p>
                  </div>
                  <select
                    value={settings.providerPreference}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        providerPreference: e.target.value as "gemini" | "groq" | "openai",
                      })
                    }
                    className="w-32 h-10 rounded-md border border-white/10 bg-midnight/30 px-3 py-2 text-sm text-ivory focus:outline-none focus:ring-1 focus:ring-violet"
                  >
                    {AI_PROVIDERS.map((p: "gemini" | "groq" | "openai") => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-ivory">
                      Default language
                    </h3>
                    <p className="text-[11px] text-lunar/50">
                      Language used for generated copy.
                    </p>
                  </div>
                  <InputLike
                    value={settings.language}
                    onChange={(e) =>
                      setSettings({ ...settings, language: e.target.value })
                    }
                  />
                </div>
              </div>
              <Button
                onClick={saveSettings}
                disabled={saving}
                className="w-auto"
              >
                {saving ? (
                  "Saving…"
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" /> Save Preferences
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* About section */}
          <Card className="rounded-lg border border-white/10 bg-midnight/30 mt-6">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-5">
                <Info className="w-5 h-5 text-violet" />
                <h2 className="font-semibold text-ivory">About</h2>
              </div>
              <div className="space-y-4 text-sm text-lunar/60">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded bg-midnight flex items-center justify-center text-lunar/40">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-ivory">Desktop & mobile</div>
                    <div className="text-[11px]">
                      Responsive workspace that adapts to your screen.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded bg-midnight flex items-center justify-center text-lunar/40">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-ivory">Preview only</div>
                    <div className="text-[11px]">
                      The YouTube preview is a visual mockup, not a published
                      video.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded bg-midnight flex items-center justify-center text-lunar/40">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-ivory">Private by default</div>
                    <div className="text-[11px]">
                      Release data stays in your browser; API keys never leave
                      the server.
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-white/5 text-[11px] text-lunar/50">
                MoonStudio v0.1.0 — AI Creative Release Workspace
              </div>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}

interface InputLikeProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function InputLike({ value, onChange }: InputLikeProps) {
  return (
    <input
      value={value}
      onChange={onChange}
      className="w-32 h-10 rounded-md border border-white/10 bg-midnight/30 px-3 py-2 text-sm text-ivory focus:outline-none focus:ring-1 focus:ring-violet"
    />
  );
}
