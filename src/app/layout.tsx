import { connection } from "next/server";
import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/app/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s — MoonStudio",
    default: "MoonStudio — From Creative Vision to Release",
  },
  description:
    "A creative workspace for the next generation of film and music. Generate release-ready marketing packages for songs, music videos, short films, and anime productions.",
  keywords: [
    "MoonStudio",
    "AI creative workspace",
    "film marketing",
    "music video promotion",
    "release checklist",
    "YouTube description generator",
  ],
  authors: [{ name: "MoonStudio" }],
  openGraph: {
    siteName: "MoonStudio",
    title: "MoonStudio — From Creative Vision to Release",
    description:
      "A creative workspace for the next generation of film and music.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "MoonStudio — From Creative Vision to Release",
    description: "A creative workspace for the next generation of film and music.",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090C",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
