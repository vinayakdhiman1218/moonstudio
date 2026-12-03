"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export function HeroSection() {
  const containerRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const sublineRef = useRef<HTMLParagraphElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      // Camera dolly-in: background layers parallax at different depths while
      // the foreground content dollies slightly toward the viewer as you scroll.
      gsap.to(layersRef.current, {
        yPercent: -18,
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });

      gsap.to(contentRef.current, {
        y: 70,
        scale: 1.04,
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });

      gsap.from(headlineRef.current, {
        clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)",
        y: 40,
        duration: 1.4,
        ease: "power4.out",
        scrollTrigger: {
          trigger: container,
          start: "top 70%",
        },
      });

      gsap.from(sublineRef.current, {
        y: 30,
        opacity: 0,
        duration: 1.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: container,
          start: "top 75%",
        },
      });

      gsap.from(buttonRef.current, {
        y: 30,
        opacity: 0,
        duration: 0.9,
        ease: "power2.out",
        scrollTrigger: {
          trigger: container,
          start: "top 80%",
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative min-h-screen w-full bg-obsidian text-ivory overflow-hidden flex flex-col items-center justify-center pt-20 pb-32"
    >
      {/* Multi-layer depth parallax backdrop */}
      <div ref={layersRef} className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,#141226_0%,#08090C_62%)]" />
        <div className="absolute top-[22%] left-[12%] w-[42%] h-[42%] bg-violet/10 rounded-full blur-[150px]" />
        <div className="absolute top-[38%] right-[8%] w-[34%] h-[34%] bg-blue/10 rounded-full blur-[130px]" />
        {/* Lunar surface: warm glow hugging the bottom of the frame */}
        <div className="absolute bottom-0 left-0 w-full h-[58%] bg-[radial-gradient(ellipse_at_bottom,rgba(157,134,255,0.16)_0%,rgba(16,18,24,0)_68%)]" />
        {/* Atmospheric shadow for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-obsidian/90" />
      </div>

      <div ref={contentRef} className="relative z-10 text-center px-6 max-w-3xl">
        <span className="inline-block mb-6 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-xs tracking-widest text-lunar/60 uppercase">
          Creative Release Workspace
        </span>

        <h1
          ref={headlineRef}
          className="font-display text-6xl md:text-8xl font-light leading-[1.05] tracking-tight text-ivory mb-6"
        >
          Every great story deserves
          <span className="relative inline-block">
            <span className="relative text-violet">a great release.</span>
          </span>
        </h1>

        <p
          ref={sublineRef}
          className="text-lg md:text-xl text-lunar/70 max-w-xl mx-auto mb-10 leading-relaxed"
        >
          A cinematic workspace for film and music creators. Generate
          release-ready marketing packages in seconds.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            ref={buttonRef as React.Ref<HTMLButtonElement>}
            size="lg"
            className="w-full sm:w-auto"
            onClick={() => {
              const el = document.getElementById("workspace-link");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Play className="w-5 h-5 mr-2" /> Enter Studio
          </Button>
          <Button variant="outline" size="lg" className="w-full sm:w-auto">
            Preview Workspace
          </Button>
        </div>
      </div>
    </section>
  );
}
