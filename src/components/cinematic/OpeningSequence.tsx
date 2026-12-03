"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";

interface OpeningSequenceProps {
  onComplete: () => void;
  skip: () => void;
}

export function OpeningSequence({ onComplete, skip }: OpeningSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isSkipped, setIsSkipped] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (completed || isSkipped) return;

    const container = containerRef.current;
    if (!container) return;

    const lunarSurface = container.querySelector(".lunar-surface");
    const moonGlow = container.querySelector(".moon-glow");
    const particles = container.querySelectorAll<HTMLElement>(".particle");
    const wordmarkLines = container.querySelectorAll<HTMLElement>(".wordmark-line");
    const hero = container.querySelector(".hero-target");

    const tl = gsap.timeline({
      onComplete: () => {
        setCompleted(true);
        onComplete();
      },
    });

    tl.set(container, { autoAlpha: 1 })
      .set([lunarSurface, moonGlow], { autoAlpha: 0 })
      .set(particles, { autoAlpha: 0 })
      .set(wordmarkLines, { y: 30, autoAlpha: 0 })
      .set(hero, { y: 40, autoAlpha: 0 });

    tl.to([lunarSurface, moonGlow], {
      autoAlpha: 1,
      duration: 1.2,
      ease: "power2.out",
    });

    tl.to(
      particles,
      {
        autoAlpha: 0.6,
        y: (i) => -20 - i * 5,
        duration: 1.5,
        stagger: 0.05,
        ease: "power1.out",
      },
      "-=0.8"
    );

    tl.to(
      wordmarkLines,
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.7,
        stagger: 0.06,
        ease: "power3.out",
      },
      "-=0.6"
    );

    tl.to(
      hero,
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.8,
        ease: "power2.out",
      },
      "-=0.4"
    );

    tl.to(container, { autoAlpha: 0, duration: 0.6, delay: 0.5 });

    return () => {
      tl.kill();
    };
  }, [completed, isSkipped, onComplete]);

  if (completed) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-obsidian text-ivory overflow-hidden"
    >
      <button
        onClick={() => {
          setIsSkipped(true);
          skip();
        }}
        className="absolute top-6 right-6 z-60 bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-lunar/70 hover:text-ivory hover:bg-white/10 transition-colors rounded md:hidden"
      >
        Skip
      </button>

      <div className="absolute inset-0 overflow-hidden">
        <div
          className="absolute top-[40%] left-[35%] w-[60%] h-[30%] bg-midnight/80 rounded-full blur-[120px] lunar-surface"
        />
        <div
          className="absolute top-[30%] left-[20%] w-[40%] h-[20%] bg-violet/20 rounded-full blur-[100px] moon-glow"
        />
      </div>

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            className="particle absolute rounded-full bg-white"
            style={{
              left: `${10 + i * 9}%`,
              top: `${20 + (i % 3) * 20}%`,
              width: `${1 + (i % 3)}px`,
              height: `${1 + (i % 3)}px`,
              opacity: 0,
            }}
          />
        ))}
      </div>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-1">
          <div className="wordmark-line text-3xl font-display font-light tracking-[-0.02em] text-lunar/60">
            Moon
          </div>
          <div className="wordmark-line text-3xl font-display font-light tracking-[-0.02em] text-ivory">
            Studio
          </div>
        </div>
      </div>

      <div className="hero-target absolute bottom-[20%] left-1/2 -translate-x-1/2 text-center pointer-events-none">
        <p className="text-sm tracking-widest text-lunar/50 uppercase">
          Enter the studio
        </p>
      </div>
    </div>
  );
}
