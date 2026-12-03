"use client";

import { useState } from "react";
import { OpeningSequence } from "@/components/cinematic/OpeningSequence";
import { HeroSection } from "@/components/cinematic/HeroSection";
import { ScrollSections } from "@/components/cinematic/ScrollSections";
import { Navigation } from "@/components/ui/navigation";

export default function LandingPage() {
  const [openingComplete, setOpeningComplete] = useState(false);

  const handleSkip = () => {
    setOpeningComplete(true);
  };

  return (
    <div className="relative min-h-screen bg-obsidian text-ivory selection:bg-violet selection:text-obsidian">
      <Navigation />

      {!openingComplete && (
        <OpeningSequence onComplete={() => setOpeningComplete(true)} skip={handleSkip} />
      )}

      <main className="relative z-10">
        <HeroSection />
        <ScrollSections />

        <section
          id="workspace-link"
          className="relative w-full bg-ivory text-obsidian py-24 md:py-36 overflow-hidden"
        >
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_-20%,#9D86FF_25%,transparent_60%)]" />
          </div>
          <div className="max-w-5xl mx-auto px-6 text-center">
            <h2 className="font-display text-3xl md:text-5xl font-light mb-6 tracking-tight">
              Enter the studio
            </h2>
            <p className="text-obsidian/60 mb-10 max-w-xl mx-auto text-sm md:text-base">
              Describe your song, music video, short film, or anime production
              and generate a complete release-ready marketing package.
            </p>
            <a
              href="/workspace"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-md bg-obsidian text-ivory font-medium hover:bg-midnight transition-colors"
            >
              Open Workspace <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
