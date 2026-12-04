/**
 * Client-side release persistence using localStorage.
 *
 * For the assignment prototype, local release history is acceptable.
 * In production this would be replaced by Supabase/PostgreSQL with RLS
 * and per-user authorization (see docs/SCALING.md).
 */

import { ReleaseInput, GeneratedContent } from "@/types";

const STORAGE_KEY = "moonstudio_releases";

export interface StoredRelease {
  id: string;
  input: ReleaseInput;
  content: GeneratedContent;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export function listReleases(): StoredRelease[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function getRelease(id: string): StoredRelease | null {
  if (typeof window === "undefined") return null;
  try {
    const releases = listReleases();
    return releases.find((r) => r.id === id) ?? null;
  } catch {
    return null;
  }
}

export function saveRelease(release: StoredRelease): void {
  if (typeof window === "undefined") return;
  try {
    const releases = listReleases();
    const existing = releases.findIndex((r) => r.id === release.id);
    if (existing >= 0) {
      releases[existing] = release;
    } else {
      releases.unshift(release);
    }
    // Keep only the most recent 50 releases
    const trimmed = releases.slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Quota exceeded or private mode — fail silently
  }
}

export function deleteRelease(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const releases = listReleases().filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(releases));
  } catch {
    // fail silently
  }
}

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
