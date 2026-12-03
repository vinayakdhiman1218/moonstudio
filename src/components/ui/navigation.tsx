"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Menu, X, Play, Film, Settings as SettingsIcon } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/workspace", label: "Create Release" },
  { href: "/workspace/history", label: "Release History" },
  { href: "/workspace/settings", label: "Settings" },
];

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed inset-y-0 left-0 w-full md:w-64 bg-obsidian/80 backdrop-blur border-r border-white/10 z-40 flex flex-col">
      <div className="flex-1 flex flex-col px-6 py-8 md:px-8 md:py-10">
        <Link
          href="/"
          className="flex items-center gap-2 mb-8 md:mb-12"
        >
          <span className="font-display font-semibold text-ivory tracking-tight text-sm">
            MoonStudio
          </span>
        </Link>

        <div className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${active ? "bg-white/10 text-ivory border-r-2 border-violet" : "text-lunar/60 hover:text-ivory hover:bg-white/5"}`}
              >
                {item.label === "Create Release" && <Play className="w-4 h-4" />}
                {item.label === "Release History" && <Film className="w-4 h-4" />}
                {item.label === "Settings" && <SettingsIcon className="w-4 h-4" />}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-auto pt-6 border-t border-white/10">
          <Link
            href="/workspace"
            className="flex w-full items-center justify-center gap-2 px-4 py-3 rounded-md text-sm font-medium border border-white/10 text-lunar/60 hover:text-ivory hover:bg-white/5 transition-colors"
          >
            Enter Studio
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-obsidian/95 z-50 flex items-center justify-center"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="text-center px-6"
            >
              <h2 className="text-3xl font-display font-light text-ivory mb-6 tracking-tight">
                Menu
              </h2>
              <div className="space-y-3">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.href}
                    onClick={() => setOpen(false)}
                    className="text-left w-full py-3 text-lunar/60 hover:text-ivory text-lg"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setOpen(false)}
                className="mt-8 text-xs tracking-widest text-lunar/40 uppercase hover:text-lunar"
              >
                Close menu
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        className="md:hidden absolute right-6 top-6 p-2 text-lunar/70 hover:text-ivory"
        aria-label="Toggle menu"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </nav>
  );
}
