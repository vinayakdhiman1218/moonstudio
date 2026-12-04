"use client";

import { useState } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useReleases } from "@/hooks/useReleases";

export default function HistoryPage() {
  const { releases, removeRelease, loading } = useReleases();
  const [deleting, setDeleting] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-lunar/50">
        Loading…
      </div>
    );
  }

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
          <h1 className="font-display font-semibold text-ivory">
            Release History
          </h1>
        </header>

        <main className="max-w-4xl mx-auto px-6 py-8">
          <p className="text-sm text-lunar/60 mb-8">
            Your saved releases on this device. Reopen a brief from the workspace to continue editing.
          </p>

          {releases.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-midnight/30 p-12 text-center">
              <Clock className="w-10 h-10 text-lunar/30 mx-auto mb-3" />
              <h3 className="text-sm font-medium text-ivory mb-2">
                No releases yet
              </h3>
              <p className="text-xs text-lunar/50 max-w-xs mx-auto">
                Generate your first release from the studio.
              </p>
              <div className="mt-6">
                <Link href="/workspace">
                  <Button>Create a Release</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-midnight/30 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-midnight/20">
                    <th className="px-6 py-3 text-xs font-semibold text-lunar/50 uppercase tracking-wider">
                      Project
                    </th>
                    <th className="px-6 py-3 text-xs font-semibold text-lunar/50 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-xs font-semibold text-lunar/50 uppercase tracking-wider">
                      Saved
                    </th>
                    <th className="px-6 py-3 text-xs font-semibold text-lunar/50 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {releases.map((r) => (
                    <tr
                      key={r.id}
                      className="hover:bg-white/3 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-midnight flex items-center justify-center text-lunar/40 text-xs">
                            {r.input.projectName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm text-ivory font-medium">
                              {r.input.projectName}
                            </div>
                            <div className="text-[11px] text-lunar/50">
                              {r.input.topic.slice(0, 60)}…
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-lunar/60">
                          {r.input.contentType.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-lunar/50">
                          {new Date(r.createdAt).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleting(r.id);
                            removeRelease(r.id);
                            setTimeout(() => setDeleting(null), 300);
                          }}
                          className="text-xs text-red-400 hover:text-red-300 underline"
                        >
                          Delete
                        </button>
                        {deleting === r.id && (
                          <span className="text-[10px] text-lunar/40 ml-2">
                            Removed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
