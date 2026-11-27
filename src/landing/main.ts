// The only script the landing pages load up front. Everything heavy (Svelte, GSAP, the slides
// and the parser worker) is fetched with dynamic imports once the visitor picks a chat.
import '@fontsource-variable/bricolage-grotesque';
import '../styles/tokens.css';
import './landing.css';
import { soundtrack } from '../lib/audio';
import { analyzeFile } from '../lib/worker';

const input = document.querySelector<HTMLInputElement>('#chat-file');
const mood = document.querySelector<HTMLInputElement>('#mood');
const status = document.querySelector<HTMLElement>('#status');
const messages = document.querySelector<HTMLTemplateElement>('#status-messages');
const main = document.querySelector<HTMLElement>('main');

// Status texts live in the page's HTML, in its language, so no dictionary ships with this script.
const message = (key: string) =>
  messages?.content.querySelector(`[data-key="${key}"]`)?.textContent ?? '';

function setStatus(key: string | null, isError = false) {
  if (!status) return;
  status.textContent = key ? message(key) : '';
  status.classList.toggle('error', isError);
}

// True while a chat is being read or its story is on screen: one story at a time.
let busy = false;

async function open(file: File | undefined) {
  if (!file || busy) return;
  busy = true;
  // Cleared right away: picking the same file again (say, after an error) must fire "change".
  if (input) input.value = '';
  setStatus('reading');
  const [result, story] = await Promise.all([
    analyzeFile(file),
    import('../story').catch(() => null),
  ]);
  const fail = (key: string) => {
    busy = false;
    setStatus(key, true);
  };
  if (!result.ok) return fail(result.reason);
  if (!story) return fail('unexpected');
  if (result.analysis.stats.totalMessages === 0) return fail('empty');

  setStatus(null);
  if (main) main.inert = true;
  document.body.classList.add('story-open');
  story.openStory({
    analysis: result.analysis,
    file,
    mood: mood?.checked ?? false,
    onclose: () => {
      busy = false;
      if (main) main.inert = false;
      document.body.classList.remove('story-open');
      input?.focus();
    },
  });
}

// Choosing a file or dropping one is the gesture browsers require before the music may play.
document.querySelector('.choose')?.addEventListener('pointerdown', () => soundtrack.unlock());
input?.addEventListener('change', () => open(input.files?.[0]));

// The whole page is a drop target, not just the button.
let depth = 0;
document.addEventListener('dragenter', (event) => {
  event.preventDefault();
  depth++;
  document.body.classList.add('dragging');
});
document.addEventListener('dragleave', () => {
  depth = Math.max(0, depth - 1);
  if (depth === 0) document.body.classList.remove('dragging');
});
document.addEventListener('dragover', (event) => event.preventDefault());
document.addEventListener('drop', (event) => {
  event.preventDefault();
  depth = 0;
  document.body.classList.remove('dragging');
  soundtrack.unlock();
  open(event.dataTransfer?.files[0]);
});

// A hint, never a redirect: offer the other language when the browser prefers it.
const hint = document.querySelector<HTMLElement>('[data-lang-hint]');
const HINT_KEY = 'cu.lang-hint-dismissed';
const pageLang = document.documentElement.lang;
const preferred = navigator.languages[0]?.slice(0, 2).toLowerCase();
let dismissed = false;
try {
  dismissed = localStorage.getItem(HINT_KEY) === '1';
} catch {
  // Storage may be unavailable (private mode); the hint simply shows again next time.
}
if (hint && !dismissed && preferred && preferred !== pageLang && hint.lang === preferred) {
  hint.hidden = false;
}
document.querySelector('[data-lang-hint-close]')?.addEventListener('click', () => {
  if (hint) hint.hidden = true;
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {
    // Not persisted: it stays hidden for this visit.
  }
});
