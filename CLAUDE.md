# Chat Unwrapped

Production domain: https://chatunwrapped.com

A "year in review" story for WhatsApp group chats. The user drops a chat export, the app parses it and plays an animated, swipeable story of stats and playful awards, then exports a shareable 9:16 card.

## Non-negotiable principles

- **100% client-side.** No backend, no API calls, no analytics, no telemetry, no external fonts or CDNs. Chat data never leaves the browser. Production builds ship a CSP with `connect-src 'self'`.
- **Opt-in AI only.** The mood feature (Transformers.js sentiment model) is off by default, loads nothing until the user opts in, and serves the model and WebAssembly runtime from the app's own origin (`public/models/`, `public/ort/`, fetched by `scripts/fetch-model.mjs` from a pinned revision with SHA-256 checks). The CSP adds `'wasm-unsafe-eval'` for it and nothing else.
- **Zero running cost.** Static hosting only (Vercel or GitHub Pages).
- **Public repo quality.** Everything (code, comments, commits, docs) in English. Comments only where the *why* is not obvious. No dead code, no TODO dumps.
- **Never commit real chats.** Fixtures are synthetic. `private/` is gitignored for local testing with real exports.
- **Original visual identity.** Inspired by year-in-review stories, but no Spotify name, logo, fonts or assets anywhere in the UI or repo.
- **Trademarks.** "WhatsApp" may appear only descriptively in text ("works with WhatsApp chat exports"), never in the product name, logo or as a brand element, and never the WhatsApp logo. Footer states the project is not affiliated with WhatsApp, Meta or Spotify.
- **SEO-first landing.** Landing content is static, crawlable HTML in each language (`/` and `/it/`), rendered at build time from `src/landing/content.ts`. The story app is lazy-loaded only after a file is chosen, so the landing stays light (under 30 KB of JS gzipped).

## Stack

- Vite + Svelte 5 (runes) + TypeScript (`strict: true`)
- GSAP for in-slide choreography (split text, timelines, counters); Svelte transitions for slide-to-slide
- fflate to unzip `.zip` exports in the browser
- @resvg/resvg-js (dev only) to render the Open Graph images and icons at build time
- @huggingface/transformers for the opt-in mood model, loaded only in its own worker
- Vitest for unit tests
- ESLint + Prettier
- Fonts self-hosted via `@fontsource/*`
- npm as package manager

Keep dependencies minimal. Ask before adding anything not listed here.

## Structure

```
site.config.ts     # site name, domain, repository and author
scripts/           # build-time: mood model fetch, OG images, icons, sitemap
src/
  landing/         # static landing pages: content per language, HTML renderer, tiny entry script
  story.ts         # lazy entry: mounts the story over the landing after a file is chosen
  lib/
    parser/      # format detection + parsing into ChatMessage[]; pure, no DOM
    stats/       # pure functions: ChatMessage[] -> stats objects
    awards/      # playful awards derived from stats
    worker/      # web worker running parser + stats off the main thread
    mood/        # opt-in sentiment model: sampling, worker, per-member mood
    slides/      # one Svelte component per slide + shared slide primitives
    share/       # Canvas 2D renderer for the 1080x1920 PNG card
    i18n/        # en + it dictionaries for the story, tiny t() helper, no library
  StoryShell.svelte
tests/
  fixtures/      # synthetic exports covering every supported format
private/         # gitignored, local real exports only
```

`parser/`, `stats/` and `awards/` are framework-agnostic and fully unit tested. UI never parses or computes stats itself.

## Supported export formats

The parser must auto-detect, never ask the user:

- Android: `27/11/26, 12:33 - Name: text`
- iOS: `[27/11/26, 12:33:05] Name: text` (often with U+200E marks)
- 12-hour clocks: `11/27/26, 12:33 PM - Name: text` (AM/PM may be preceded by U+202F)
- 2-digit and 4-digit years, `/` `.` `-` date separators
- Day/month order inferred by scanning the file for a field > 12; fall back to locale-typical order
- Multiline messages (continuation lines without a timestamp belong to the previous message)
- System messages (no `Name:`): joins, leaves, encryption notice, subject changes; keep them typed, exclude from author stats
- Media placeholders and deleted messages in at least English and Italian (`<Media omitted>`, `<Media omessi>`, `This message was deleted`, `Questo messaggio è stato eliminato`, `immagine omessa`, etc.)
- iOS app quirks: system events come from the group or the actor with a U+200E-prefixed body, names wrapped in U+2068/U+2069, U+2060 between the letters of @mentions, `caption <allegato: 00000150-PHOTO-….jpg>` when media is included, a trailing `<Questo messaggio è stato modificato>` / `<This message was edited>` on edited messages (stripped), multi-line `SONDAGGIO:` / `POLL:` polls (kind `poll`)
- WhatsApp Web: iOS-style bracketed lines without U+200E, an untimestamped encryption notice as the first line, the exporting user labelled `Tu` / `You`, placeholders like `<messaggio vocale omesso>` or `<immagine omessa> caption`, calls as `[date] - [Chiamata]`, albums as a `<Messaggio album>` line followed by one placeholder per item
- `.zip` input: find the `.txt` inside (`_chat.txt` on iOS, `WhatsApp Chat with X.txt` / `Chat WhatsApp con X.txt` on Android, `chat.txt` next to a `chat.md` from WhatsApp Web)

Every format has a fixture and tests. Unknown format = clear error message, never a silent empty result.

## Definitions used by stats

- **Session**: messages separated by less than 4 hours of silence.
- **Conversation starter**: first message of a session.
- **Reply time**: time between a message and the next message by a different author within the same session.
- **Left on read**: last message of a session that nobody answered.

Keep thresholds as named constants in one file.

## UX

- Landing page per language (drop zone above the fold) -> processing -> story -> share card.
- Story: full-screen, tap right/left or arrow keys to navigate, auto-advance with a progress bar per slide, pause on hold.
- Mobile-first, works offline once loaded.
- Respect `prefers-reduced-motion`.
- Language follows the page (`/` English, `/it/` Italian), with a language switcher link. A different browser language only shows a dismissible suggestion, never a redirect.

## Commands

- `npm run dev`
- `npm run build`
- `npm run test`
- `npm run lint`

Run `npm run test` and `npm run lint` before declaring any task done.
