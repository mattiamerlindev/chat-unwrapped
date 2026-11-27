# Chat Unwrapped

Turn a WhatsApp group chat export into an animated, swipeable story: who talks the most, when the group comes alive, the busiest day, the group's most used (and dirtiest) words, everyone's favourite words and emoji, who replies fastest, who gets left on read, and a round of playful awards. It ends with a 1080×1920 card ready to share.

Everything runs in your browser. Your chat is never uploaded anywhere. Try it at **[chatunwrapped.com](https://chatunwrapped.com)** ([in italiano](https://chatunwrapped.com/it/)).

<p align="center">
  <img src="docs/demo.gif" alt="The story playing on a phone: group name, message count, leaderboard, awards and the share card" width="320" />
</p>

## Optional: everyone's mood

Turn on **Also read everyone's mood** before choosing the file to add a mood slide: who sends the most positive messages, and who brings the most drama. It uses a small multilingual sentiment model ([distilbert-base-multilingual-cased-sentiments-student](https://huggingface.co/Xenova/distilbert-base-multilingual-cased-sentiments-student), English and Italian included) that runs in your browser with [Transformers.js](https://huggingface.co/docs/transformers.js).

It is off by default. The first time, it downloads about 153 MB (the model plus its WebAssembly runtime) from the same site, never from a third party, and the browser keeps it for next time. Scoring a few hundred messages takes around a minute on a laptop and longer on a phone.

## How to export your chat

You can export with or without media. Without media is faster and works just as well.

**Android**

1. Open the group in WhatsApp.
2. Tap ⋮ → More → Export chat → Without media.
3. Save the file, or share it to yourself, then drop the `.txt` (or `.zip`) on the page.

**iPhone**

1. Open the group in WhatsApp.
2. Tap the group name at the top → Export chat → Without media.
3. Save to Files, then drop the `.zip` on the page.

Chats exported from WhatsApp Web work too. Both English and Italian exports are supported, with 12- and 24-hour clocks.

## Privacy

Chat Unwrapped has no backend. The page is static files, and parsing, statistics and the share image all happen on your device:

- There are no analytics, no tracking, no external fonts and no CDNs.
- The production build ships a Content Security Policy with `connect-src 'self'`, so the browser itself refuses to send data to any other server.
- The share card is only created when you tap Share or Download, and only goes where you send it.
- The optional mood model is served by the site itself, like every other file. The CSP allows `'wasm-unsafe-eval'` so it can compile its WebAssembly runtime; it does not allow JavaScript `eval` or any other host.

**Check it yourself:**

1. Open the site and open DevTools (F12, or ⌥⌘I on a Mac) → Network.
2. Drop your chat and watch the story.
3. Every request goes to the site's own address, and they are all files the app loads to run: scripts, styles, fonts, icons. None of them carries your chat.

## Run it locally

Requires Node.js 24, whose built-in TypeScript support runs the build scripts. Before `dev` and `build`, two scripts prepare `public/`: one downloads the mood model (~136 MB) from a pinned revision and checks every file's SHA-256 (later runs reuse it), the other renders the Open Graph images, icons and `sitemap.xml`.

```sh
npm install
npm run dev      # development server with hot reload
npm run test     # unit tests (Vitest)
npm run lint     # ESLint, Prettier and svelte-check
npm run build    # production build in dist/
npm run preview  # serve the production build
```

## Architecture

```
/ and /it/  static HTML landing pages, written at build time (src/landing)
   │        ~3 KB of JS: file picker, drag and drop, language hint
   ▼ a chat is chosen
Web Worker ─────────────────────────────────▶ main thread (lazy-loaded)
unzip (fflate)                               story player + slides
parser  → ChatMessage[]                      (Svelte transitions, GSAP)
stats   → per-person and group stats                │
awards  → winners                                   ▼
                                             share card (Canvas 2D → PNG)
```

| Folder           | What it does                                                                                                                      |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/parser` | Detects the export format (Android, iOS, WhatsApp Web; 12/24h; day/month order) and turns text into typed messages. Pure, no DOM. |
| `src/lib/stats`  | Pure functions from messages to stats: sessions, reply times, conversation starters, left on read, top words and emoji, streaks.  |
| `src/lib/awards` | Derives the awards from the stats, with their English and Italian titles.                                                         |
| `src/lib/worker` | Runs the parser, stats and awards off the main thread, so large chats never freeze the page.                                      |
| `src/lib/slides` | The story player (progress bars, tap and hold, keyboard, auto-advance) and one Svelte component per slide.                        |
| `src/lib/share`  | Lays out and draws the share card with the Canvas 2D API, then shares it with the Web Share API or downloads it.                  |
| `src/lib/i18n`   | English and Italian dictionaries and number and date formatting. The language follows the browser and can be switched.            |
| `tests/fixtures` | Synthetic exports covering every supported format. No real chats, ever.                                                           |

Definitions used by the stats:

- **Session:** messages separated by less than 4 hours of silence.
- **Conversation starter:** the first message of a session.
- **Reply time:** time between a message and the next one by someone else, within a session.
- **Left on read:** the last message of a session, which nobody answered.

The thresholds live in [`src/lib/stats/constants.ts`](src/lib/stats/constants.ts).

## Deploying

The site is a static build. [`vercel.json`](vercel.json) sets the build, long-lived caching for hashed assets and security headers, including the same Content Security Policy as the built page plus `frame-ancestors 'none'`. It also sets clean URLs, a 308 redirect from www to the apex domain and HSTS. Any static host works: serve `dist/`.

## License

[MIT](LICENSE)
