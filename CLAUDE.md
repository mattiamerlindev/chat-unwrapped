# groupchat-unwrapped

A "year in review" story for WhatsApp group chats. The user drops a chat export, the app parses it and plays an animated, swipeable story of stats and playful awards, then exports a shareable 9:16 card.

## Non-negotiable principles

- **100% client-side.** No backend, no API calls, no analytics, no telemetry, no external fonts or CDNs. Chat data never leaves the browser. Production builds ship a CSP with `connect-src 'self'`.
- **Zero running cost.** Static hosting only (Vercel or GitHub Pages).
- **Public repo quality.** Everything (code, comments, commits, docs) in English. Comments only where the *why* is not obvious. No dead code, no TODO dumps.
- **Never commit real chats.** Fixtures are synthetic. `private/` is gitignored for local testing with real exports.
- **Original visual identity.** Inspired by year-in-review stories, but no Spotify name, logo, fonts or assets anywhere in the UI or repo.

## Stack

- Vite + Svelte 5 (runes) + TypeScript (`strict: true`)
- GSAP for in-slide choreography (split text, timelines, counters); Svelte transitions for slide-to-slide
- fflate to unzip `.zip` exports in the browser
- Vitest for unit tests
- ESLint + Prettier
- Fonts self-hosted via `@fontsource/*`
- npm as package manager

Keep dependencies minimal. Ask before adding anything not listed here.

## Structure

```
src/
  lib/
    parser/      # format detection + parsing into ChatMessage[]; pure, no DOM
    stats/       # pure functions: ChatMessage[] -> stats objects
    awards/      # playful awards derived from stats
    worker/      # web worker running parser + stats off the main thread
    slides/      # one Svelte component per slide + shared slide primitives
    share/       # Canvas 2D renderer for the 1080x1920 PNG card
    i18n/        # en + it dictionaries, tiny t() helper, no library
  App.svelte
  main.ts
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
- `.zip` input: find the `.txt` inside (`_chat.txt` on iOS, `WhatsApp Chat with X.txt` / `Chat WhatsApp con X.txt` on Android)

Every format has a fixture and tests. Unknown format = clear error message, never a silent empty result.

## Definitions used by stats

- **Session**: messages separated by less than 4 hours of silence.
- **Conversation starter**: first message of a session.
- **Reply time**: time between a message and the next message by a different author within the same session.
- **Left on read**: last message of a session that nobody answered.

Keep thresholds as named constants in one file.

## UX

- Single page: drop zone -> processing -> story -> share card.
- Story: full-screen, tap right/left or arrow keys to navigate, auto-advance with a progress bar per slide, pause on hold.
- Mobile-first, works offline once loaded.
- Respect `prefers-reduced-motion`.
- UI language follows the browser (it/en), switchable.

## Commands

- `npm run dev`
- `npm run build`
- `npm run test`
- `npm run lint`

Run `npm run test` and `npm run lint` before declaring any task done.
