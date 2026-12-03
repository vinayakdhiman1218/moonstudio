"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface Feature {
  title: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    title: "YouTube Titles",
    body: "Five distinct, SEO-conscious title suggestions tailored to your content type, genre, and tone.",
  },
  {
    title: "Descriptions & Hashtags",
    body: "Professional long and short descriptions plus relevant hashtags and search tags for discoverability.",
  },
  {
    title: "Social Captions",
    body: "Instagram captions and short-form video captions optimized for TikTok, Reels, and Shorts.",
  },
  {
    title: "Thumbnail Concepts",
    body: "AI image generation prompts and thumbnail text options to design your cover art.",
  },
  {
    title: "Release Checklist",
    body: "A concise, actionable checklist so nothing slips before you publish.",
  },
];

export function ScrollSections() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      const parallaxElements = gsap.utils.toArray<HTMLElement>(".scroll-parallax");
      parallaxElements.forEach((el, i) => {
        gsap.to(el as unknown as HTMLElement, {
          y: -(i * 80),
          ease: "none",
          scrollTrigger: {
            trigger: container,
            start: "top bottom",
            end: "bottom top",
            scrub: 1,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>(".feature-reveal").forEach((el) => {
        gsap.from(el as unknown as HTMLElement, {
          y: 40,
          opacity: 0,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        });
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-midnight py-24 md:py-32 overflow-hidden"
    >
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/3 left-1/4 w-[40%] h-[40%] bg-violet/10 rounded-full blur-[120px] scroll-parallax" />
        <div className="absolute bottom-1/4 right-1/5 w-[50%] h-[30%] bg-blue/8 rounded-full blur-[120px] scroll-parallax" />
      </div>

      <div className="max-w-5xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="feature-reveal group relative p-8 rounded-md border border-white/10 bg-midnight/30 transition-colors hover:border-white/20"
            >
              <h3 className="font-display text-xl font-semibold text-ivory mb-3">
                {feature.title}
              </h3>
              <p className="text-lunar/60 leading-relaxed text-sm">{feature.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-12 border-t border-white/10 text-center">
          <h2 className="font-display text-3xl md:text-4xl font-light text-ivory mb-4 tracking-tight">
            Ready to release your work?
          </h2>
          <p className="text-lunar/60 mb-8 max-w-xl mx-auto">
            Build your complete marketing package in one place.
          </p>
          <a
            href="#workspace-link"
            className="inline-flex items-center gap-2 text-violet font-medium hover:text-ivory transition-colors"
          >
            Enter Studio <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}
