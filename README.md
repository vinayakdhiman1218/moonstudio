# MoonStudio — AI Creative Release Workspace

MoonStudio is a Next.js web app where creators describe a song, music video, short film, or anime production and generate a complete release-ready marketing package through a real AI provider. It ships with a cinematic landing page, a professional creative workspace, and secure server-side AI generation — no API keys ever reach the browser.

## Features

- **Cinematic landing page** — skippable lunar opening sequence, hero section, and scroll-driven parallax sections (GSAP/ScrollTrigger + Framer Motion).
- **AI generation package** — from a creative brief, generate:
  - 5 YouTube titles
  - Short & long descriptions
  - YouTube tags & hashtags
  - Instagram caption
  - Short-form caption (TikTok/Reels/Shorts)
  - Thumbnail prompt & thumbnail text options
  - Promotional hooks & audience positioning
  - Release checklist
- **Workspace** — Overview, Create Release, Release History, Settings (all functional, no placeholders).
- **Edit / copy / regenerate / save / export** — edit any section inline, copy to clipboard, regenerate individual sections, save releases, and export as TXT, Markdown, or JSON.
- **YouTube preview** — visual mockup, clearly labeled as a preview, not a published video.
- **Loading / error / empty states** throughout.
- **Duplicate prevention** — releases keyed by unique ID.
- **Security** — server-side validation (Zod), rate limiting, CSP headers, API keys never exposed to the client, `.env` ignored by git.
- **Reduced motion** — `prefers-reduced-motion` respected across animations.

## Tech Stack

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack dev)
- [React 19](https://react.dev/) with TypeScript strict mode
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Framer Motion](https://www.framer.com/motion/) & [GSAP](https://gsap.com/) (ScrollTrigger)
- [Zod](https://zod.dev/) (runtime validation)
- [lucide-react](https://lucide.dev/) (icons)
- [Vitest](https://vitest.dev/) + [jsdom](https://github.com/jsdom/jsdom) + [Testing Library](https://testing-library.com/) (unit/integration tests)

## Getting Started

### Prerequisites

Node.js 20+ and npm.

### Install

```bash
cd moonstudio
npm install
```

### Environment

Copy `.env.example` to `.env` and add at least one AI provider key:

```bash
cp .env.example .env
```

Then edit `.env` and set, for example:

```
AI_PROVIDER=gemini
GEMINI_API_KEY=your_actual_key
GEMINI_MODEL=gemini-3.8-flash
```

If no provider key is configured, the app returns clearly labeled sample previews instead of live AI output.

### Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start Turbopack dev server (localhost:3000) |
| `npm run build` | Production build (Turbopack) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest test suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npx playwright test` | Run Playwright end-to-end tests |
| `npx k6 run k6/load.js` | Run k6 load script (mock provider) |

## Project Structure

```
moonstudio/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Cinematic landing page
│   │   ├── api/generate/route.ts     # Server-side AI generation endpoint
│   │   ├── layout.tsx                # Root layout + fonts
│   │   └── workspace/
│   │       ├── page.tsx              # Create Release (main workspace)
│   │       ├── history/page.tsx      # Release history
│   │       └── settings/page.tsx     # Settings & storage management
│   ├── components/
│   │   ├── cinematic/                # OpeningSequence, HeroSection, ScrollSections
│   │   ├── ui/                       # Button, Input, Textarea, Card, Badge, cn, navigation
│   │   └── workspace/                # ReleaseInputPanel, ReleaseOutput
│   ├── config/app.ts                 # Brand config, generation limits, content types
│   ├── hooks/useReleases.ts          # localStorage-backed release state
│   ├── lib/ai/provider.ts            # Gemini / Groq / OpenAI abstraction
│   ├── lib/releases/storage.ts       # localStorage persistence
│   ├── lib/security/rate-limit.ts    # Fixed-window rate limiter
│   ├── lib/validation/schemas.ts     # Zod request schemas
│   └── types/index.ts                # Domain types
├── vitest.config.mts                 # Vitest config (jsdom)
├── .env.example                      # Example env (copy to .env)
├── .gitignore                        # Excludes node_modules, .env*, .next, etc.
├── package.json
├── tsconfig.json
└── README.md
```

## AI Provider Setup

MoonStudio supports three providers. The active provider is chosen via `AI_PROVIDER` (defaults to `gemini`). API keys are read **only on the server** — never sent to the browser.

| Provider | Required Env Var | Optional Model Env Var |
|----------|------------------|------------------------|
| Gemini   | `GEMINI_API_KEY` | `GEMINI_MODEL` |
| Groq     | `GROQ_API_KEY`   | `GROQ_MODEL` |
| OpenAI   | `OPENAI_API_KEY` | `OPENAI_MODEL` |

### Gemini (default)

Get a key from [Google AI Studio](https://aistudio.google.com/app/apikey):

```
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-1.5-flash-latest
```

### Groq

Get a key from [Groq Console](https://console.groq.com/keys):

```
AI_PROVIDER=groq
GROQ_API_KEY=your_key
GROQ_MODEL=llama-3.1-8b-instant
```

### OpenAI

Get a key from [OpenAI API keys](https://platform.openai.com/api-keys):

```
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-4o-mini
```

### No key configured

If no key is set for the selected provider, `/api/generate` returns clearly labeled **sample preview** content (`isSample: true`) and the UI shows a "Sample preview" banner. This is never presented as live AI output.

## Security

- **API keys are server-side only.** `src/app/api/generate/route.ts` reads `process.env.*` keys and calls the provider. The browser never sees them.
- **Request validation.** Every generation request is validated with Zod (`src/lib/validation/schemas.ts`) before reaching the AI provider.
- **Rate limiting.** A fixed-window rate limiter (`src/lib/security/rate-limit.ts`) caps requests per IP (20 per 15 minutes by default).
- **No credentials in git.** `.env*` is ignored by `.gitignore`. Only `.env.example` is committed.
- **CSP headers** are applied via Next.js headers config.

## Testing

The test suite covers validation, rate limiting, and storage:

```bash
npm test        # run once
npm run test:watch  # watch mode
```

| Test file | What it covers |
|-----------|----------------|
| `src/lib/validation/schemas.test.ts` | Zod input schema: valid/invalid inputs, field limits, content types, defaults |
| `src/lib/security/rate-limit.test.ts` | Fixed-window rate limiter: allow, reject at limit, separate keys, reset |
| `src/lib/releases/storage.test.ts` | localStorage persistence: list, save, get, delete, id uniqueness, 50-release cap |

All tests run in `jsdom` so `window.localStorage` is available.

## Deployment

### Vercel (recommended)

The easiest deployment path is [Vercel](https://vercel.com):

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Add your environment variables (`GEMINI_API_KEY`, etc.) in the Vercel project settings.
4. Deploy.

### Docker / other platforms

```bash
npm run build
npm run start
```

The app listens on port 3000 by default.

## Limitations (Prototype)

- **Persistence:** Releases are stored in `localStorage` (client-side only). Data is private to your device and cleared if you clear browser storage. Production is planned to move to Supabase/PostgreSQL with per-user authorization.
- **Rate limiter:** In-memory, per-server-instance. Behind a multi-instance deployment, back it with Redis for distributed rate limiting.
- **YouTube preview:** A visual mockup only — not a published video.
- **Sample mode:** Without a configured API key, generation returns labeled sample content, not live AI output.

## License

MIT
