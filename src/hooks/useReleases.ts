"use client";

import { useState, useCallback, useEffect } from "react";
import {
  listReleases,
  saveRelease,
  deleteRelease,
  generateId,
  StoredRelease,
} from "@/lib/releases/storage";
import { ReleaseInput, GeneratedContent } from "@/types";

export function useReleases() {
  const [releases, setReleases] = useState<StoredRelease[]>([]);
  const [loading, setLoading] = useState(true);

  // Load persisted releases from client-side localStorage on mount.
  // localStorage is browser-only (not available during SSR), so this
  // intentionally sets state in an effect.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReleases(listReleases());
    setLoading(false);
  }, []);

  const addRelease = useCallback(
    (input: ReleaseInput, content: GeneratedContent, isSample: boolean): StoredRelease => {
      const now = new Date().toISOString();
      const release: StoredRelease = {
        id: generateId(),
        isSample,
        input,
        content,
        createdAt: now,
        updatedAt: now,
      };
      saveRelease(release);
      setReleases((prev) => [release, ...prev]);
      return release;
    },
    []
  );

  const updateRelease = useCallback(
    (id: string, content: GeneratedContent, isSample?: boolean) => {
      const now = new Date().toISOString();
      setReleases((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, content, isSample: isSample ?? r.isSample, updatedAt: now } : r
        );
        next.forEach((r) => saveRelease(r));
        return next;
      });
    },
    []
  );

  const removeRelease = useCallback((id: string) => {
    deleteRelease(id);
    setReleases((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const getReleaseById = useCallback((id: string) => {
    return releases.find((r) => r.id === id) ?? null;
  }, [releases]);

  return {
    releases,
    loading,
    addRelease,
    updateRelease,
    removeRelease,
    getReleaseById,
  };
}
