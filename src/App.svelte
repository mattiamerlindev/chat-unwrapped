<script lang="ts">
  import { formatNumber, type MessageKey } from './lib/i18n';
  import { i18n, t, toggleLocale } from './lib/i18n/locale.svelte';
  import { soundtrack } from './lib/audio';
  import { analyzeMood, MOOD_DOWNLOAD_BYTES, type MoodState } from './lib/mood';
  import { SHAPES, shapePath } from './lib/slides/shape';
  import type StoryComponent from './lib/slides/Story.svelte';
  import { analyzeFile, type Analysis } from './lib/worker';

  type View =
    | { name: 'drop'; error?: MessageKey }
    | { name: 'reading' }
    | { name: 'story'; analysis: Analysis; Story: typeof StoryComponent };

  let view = $state<View>({ name: 'drop' });
  let dragging = $state(false);
  // Off by default: the sentiment model is only downloaded when the user asks for it.
  let moodOptIn = $state(false);
  let mood = $state<MoodState | null>(null);
  let cancelMood: (() => void) | undefined;

  const moodSize = $derived(`${formatNumber(MOOD_DOWNLOAD_BYTES / 1e6, i18n.locale)} MB`);

  function stopMood() {
    cancelMood?.();
    cancelMood = undefined;
    mood = null;
  }

  function close() {
    stopMood();
    view = { name: 'drop' };
  }

  async function open(file: File | undefined) {
    if (!file) return;
    view = { name: 'reading' };
    stopMood();
    if (moodOptIn) {
      // Started right away: the model download is the slow part.
      mood = { status: 'download', share: 0 };
      cancelMood = analyzeMood(file, (event) => {
        mood =
          event.type === 'done'
            ? { status: 'done', mood: event.mood }
            : event.type === 'error'
              ? { status: 'error' }
              : { status: event.type, share: event.share };
      });
    }
    // The story (GSAP and slides) is only needed after a file is chosen: fetch it while parsing.
    const [result, story] = await Promise.all([
      analyzeFile(file),
      import('./lib/slides/Story.svelte').catch(() => null),
    ]);
    if (!result.ok) view = { name: 'drop', error: `error.${result.reason}` };
    else if (!story) view = { name: 'drop', error: 'error.unexpected' };
    else if (result.analysis.stats.totalMessages === 0)
      view = { name: 'drop', error: 'error.empty' };
    else view = { name: 'story', analysis: result.analysis, Story: story.default };
    if (view.name === 'drop') stopMood();
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    soundtrack.unlock();
    dragging = false;
    open(event.dataTransfer?.files[0]);
  }
</script>

{#if view.name === 'story'}
  <view.Story analysis={view.analysis} {mood} onclose={close} />
{:else}
  <main
    class:dragging
    ondragover={(e) => {
      e.preventDefault();
      dragging = true;
    }}
    ondragleave={() => (dragging = false)}
    ondrop={onDrop}
  >
    <svg class="bubble" viewBox="0 0 100 100" aria-hidden="true">
      <path d={shapePath(SHAPES.bubble)} />
    </svg>

    <button type="button" class="lang" onclick={toggleLocale}>{t('lang.switch')}</button>

    <div class="copy">
      <h1>{t('drop.title')}</h1>
      <p class="hint">{t('drop.hint')}</p>

      <label class="mood">
        <input type="checkbox" role="switch" bind:checked={moodOptIn} />
        <span>
          <strong>{t('mood.toggle')}</strong>
          <small>{t('mood.toggleHint', { size: moodSize })}</small>
        </span>
      </label>

      {#if view.name === 'reading'}
        <p class="status" role="status">{t('drop.reading')}</p>
      {:else}
        <!-- Tapping here is the user gesture that lets the story's music start. -->
        <label class="choose" onpointerdown={() => soundtrack.unlock()}>
          <input
            type="file"
            accept=".txt,.zip,text/plain,application/zip"
            onchange={(e) => open(e.currentTarget.files?.[0])}
          />
          {t('drop.choose')}
        </label>
        {#if view.error}
          <p class="error" role="alert">{t(view.error)}</p>
        {/if}
      {/if}

      <p class="privacy">{t('drop.privacy')}</p>
    </div>
  </main>
{/if}

<style>
  main {
    position: relative;
    display: grid;
    align-content: end;
    min-height: 100dvh;
    padding: 1.5rem 1.25rem 2.5rem;
    overflow: hidden;
    background: var(--grape);
    color: var(--paper);
  }

  .bubble {
    position: absolute;
    top: -12vmin;
    right: -22vmin;
    width: min(110vmin, 760px);
    fill: var(--tangerine);
    transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .dragging .bubble {
    transform: scale(1.12) rotate(-6deg);
  }

  .lang {
    position: absolute;
    top: 1rem;
    left: 1.25rem;
    min-height: 44px;
    padding: 0 0.25rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  .copy {
    position: relative;
    display: grid;
    gap: 1.1rem;
    max-width: 36rem;
  }

  h1 {
    font-size: clamp(2.6rem, 11vw, 5.5rem);
    font-weight: 800;
    line-height: 0.95;
    letter-spacing: -0.035em;
  }

  .hint {
    max-width: 34ch;
    font-size: 1.15rem;
    line-height: 1.4;
  }

  .choose {
    justify-self: start;
    position: relative;
    display: inline-grid;
    place-items: center;
    min-height: 52px;
    padding: 0 1.6rem;
    border-radius: 99px 99px 99px 6px;
    background: var(--butter);
    color: var(--night);
    font-size: 1.1rem;
    font-weight: 750;
    cursor: pointer;
  }

  .choose:focus-within,
  .lang:focus-visible {
    outline: 3px solid var(--paper);
    outline-offset: 3px;
  }

  input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  .mood {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.85rem;
    align-items: start;
    max-width: 38ch;
    cursor: pointer;
  }

  .mood span {
    display: grid;
    gap: 0.2rem;
    line-height: 1.35;
  }

  .mood small {
    font-size: 0.95rem;
    opacity: 0.8;
  }

  .mood input {
    position: relative;
    inset: auto;
    width: 3.1rem;
    height: 1.8rem;
    margin: 0;
    border-radius: 99px;
    background: color-mix(in srgb, var(--paper) 25%, transparent);
    opacity: 1;
    appearance: none;
    transition: background-color 0.2s;
  }

  .mood input::before {
    content: '';
    position: absolute;
    top: 0.2rem;
    left: 0.2rem;
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 50%;
    background: var(--paper);
    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .mood input:checked {
    background: var(--mint);
  }

  .mood input:checked::before {
    transform: translateX(1.3rem);
    background: var(--night);
  }

  .mood input:focus-visible {
    outline: 3px solid var(--paper);
    outline-offset: 3px;
  }

  .status {
    font-size: 1.25rem;
    font-weight: 700;
  }

  .error {
    max-width: 38ch;
    padding: 0.8rem 1rem;
    border-radius: 14px 14px 14px 4px;
    background: var(--pink);
    color: var(--night);
    line-height: 1.35;
  }

  .privacy {
    max-width: 38ch;
    opacity: 0.75;
    line-height: 1.4;
  }
</style>
