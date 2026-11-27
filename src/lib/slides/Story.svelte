<script lang="ts">
  import { onMount } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { loadSoundOn, saveSoundOn, soundtrack, type Energy } from '../audio';
  import { t } from '../i18n/locale.svelte';
  import type { MoodState } from '../mood';
  import type { Analysis } from '../worker';
  import AwardSlide from './AwardSlide.svelte';
  import Bubble from './Bubble.svelte';
  import { buildSlides, SLIDE_MS, type SlideKind } from './build';
  import HourSlide from './HourSlide.svelte';
  import IntroSlide from './IntroSlide.svelte';
  import LeaderboardSlide from './LeaderboardSlide.svelte';
  import LeftOnReadSlide from './LeftOnReadSlide.svelte';
  import MemberSlide from './MemberSlide.svelte';
  import MoodSlide from './MoodSlide.svelte';
  import { providePlayer } from './motion.svelte';
  import OutroSlide from './OutroSlide.svelte';
  import RecordSlide from './RecordSlide.svelte';
  import SwearsSlide from './SwearsSlide.svelte';
  import WordsSlide from './WordsSlide.svelte';
  import RepliesSlide from './RepliesSlide.svelte';
  import type { ShapeName } from './shape';
  import TotalSlide from './TotalSlide.svelte';

  let {
    analysis,
    mood = null,
    onclose,
  }: { analysis: Analysis; mood?: MoodState | null; onclose: () => void } = $props();

  const slides = $derived(buildSlides(analysis, mood !== null));
  let index = $state(0);
  let elapsed = $state(0);
  let manualPause = $state(false);
  let held = $state(false);
  const paused = $derived(manualPause || held);
  providePlayer({
    get paused() {
      return paused;
    },
  });

  const current = $derived(slides[index] ?? slides[0]);
  const duration = $derived(current ? SLIDE_MS[current.kind] : 1);
  // The mood slide holds until the model has finished, however long the download takes.
  const waiting = $derived(
    current?.kind === 'mood' && (mood?.status === 'download' || mood?.status === 'classify'),
  );

  // The music builds through the stats, peaks on the awards and settles for the outro.
  const ENERGY: Record<SlideKind, Energy> = {
    intro: 0,
    total: 1,
    leaderboard: 2,
    hour: 2,
    record: 2,
    words: 2,
    swears: 3,
    member: 2,
    replies: 2,
    leftOnRead: 2,
    mood: 1,
    award: 3,
    outro: 1,
  };

  let soundOn = $state(loadSoundOn());

  $effect(() => {
    soundtrack.energy = ENERGY[current?.kind ?? 'intro'];
  });

  $effect(() => {
    if (soundOn && !paused) soundtrack.play();
    else soundtrack.pause();
  });

  // Any tap or key press counts as the gesture browsers require before audio may start.
  function unlockSound() {
    soundtrack.unlock();
    if (soundOn && !paused) soundtrack.play();
  }

  function toggleSound() {
    soundOn = !soundOn;
    saveSoundOn(soundOn);
    if (soundOn) unlockSound();
  }

  const SHAPE: Record<SlideKind, ShapeName> = {
    intro: 'bubble',
    total: 'blob',
    leaderboard: 'pebble',
    hour: 'clover',
    record: 'blob',
    words: 'bubble',
    swears: 'burst',
    member: 'bubble',
    replies: 'pebble',
    leftOnRead: 'clover',
    mood: 'pebble',
    award: 'burst',
    outro: 'bubble',
  };
  const shapeAt = (i: number) => SHAPE[slides[i]?.kind ?? 'intro'];

  // Ink stays dark on every background except grape, for readable small text.
  const THEMES = [
    { bg: 'var(--grape)', ink: 'var(--paper)', shape: 'var(--tangerine)' },
    { bg: 'var(--butter)', ink: 'var(--night)', shape: 'var(--sky)' },
    { bg: 'var(--mint)', ink: 'var(--night)', shape: 'var(--grape)' },
    { bg: 'var(--tangerine)', ink: 'var(--night)', shape: 'var(--butter)' },
    { bg: 'var(--sky)', ink: 'var(--night)', shape: 'var(--pink)' },
    { bg: 'var(--pink)', ink: 'var(--night)', shape: 'var(--grape)' },
  ] as const;
  const theme = $derived(THEMES[index % THEMES.length] ?? THEMES[0]);

  const next = () => {
    if (index < slides.length - 1) {
      index++;
      elapsed = 0;
    } else {
      elapsed = duration;
    }
  };
  const prev = () => {
    if (index > 0) index--;
    elapsed = 0;
  };
  const restart = () => {
    soundtrack.rewind();
    index = 0;
    elapsed = 0;
    manualPause = false;
  };

  onMount(() => {
    soundtrack.rewind();
    let frame = requestAnimationFrame(function tick(now) {
      // Long frames (busy main thread, background tab) must not skip slides.
      const delta = Math.min(now - last, 100);
      last = now;
      if (!paused && !waiting && elapsed < duration) {
        elapsed = Math.min(duration, elapsed + delta);
        if (elapsed >= duration && index < slides.length - 1) next();
      }
      frame = requestAnimationFrame(tick);
    });
    let last = performance.now();
    const onVisibility = () => {
      if (document.hidden) manualPause = true;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      soundtrack.pause();
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  });

  function onKey(event: KeyboardEvent) {
    unlockSound();
    if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') prev();
    else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      manualPause = !manualPause;
    } else if (event.key === 'Escape') onclose();
  }

  // A short press navigates (left third goes back), a long press pauses until release.
  const HOLD_MS = 220;
  let pressing = false;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;

  function onPointerDown() {
    unlockSound();
    pressing = true;
    holdTimer = setTimeout(() => (held = true), HOLD_MS);
  }

  function onPointerUp(event: PointerEvent) {
    clearTimeout(holdTimer);
    if (!pressing) return;
    pressing = false;
    if (held) {
      held = false;
      return;
    }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (event.clientX - rect.left < rect.width / 3) prev();
    else next();
  }

  function onPointerCancel() {
    clearTimeout(holdTimer);
    pressing = false;
    held = false;
  }

  const stop = (event: Event) => event.stopPropagation();

  const transitionMs = () => (prefersReducedMotion.current ? 0 : 650);

  function reveal(_node: Element) {
    return {
      duration: transitionMs(),
      easing: cubicOut,
      css: (p: number) => `clip-path: circle(${p * 150}% at 0% 100%)`,
    };
  }

  // Keeps the outgoing slide underneath while the next one is revealed over it.
  const linger = (_node: Element) => ({ duration: transitionMs(), css: () => 'z-index: 0' });
</script>

<svelte:window onkeydown={onKey} />

<div class="story">
  <div
    class="frame"
    role="presentation"
    onpointerdown={onPointerDown}
    onpointerup={onPointerUp}
    onpointercancel={onPointerCancel}
    onpointerleave={onPointerCancel}
    oncontextmenu={(e) => e.preventDefault()}
  >
    {#key index}
      {#if current}
        <section
          class="slide"
          style:--bg={theme.bg}
          style:--ink={theme.ink}
          style:--shape={theme.shape}
          aria-roledescription="slide"
          aria-label={t('story.position', { i: index + 1, n: slides.length })}
          in:reveal
          out:linger
        >
          <Bubble shape={shapeAt(index)} from={shapeAt(index - 1)} />
          {#if current.kind === 'intro'}
            <IntroSlide {analysis} />
          {:else if current.kind === 'total'}
            <TotalSlide {analysis} />
          {:else if current.kind === 'leaderboard'}
            <LeaderboardSlide {analysis} />
          {:else if current.kind === 'hour'}
            <HourSlide {analysis} />
          {:else if current.kind === 'record'}
            <RecordSlide {analysis} />
          {:else if current.kind === 'words'}
            <WordsSlide {analysis} />
          {:else if current.kind === 'swears'}
            <SwearsSlide {analysis} />
          {:else if current.kind === 'member'}
            <MemberSlide author={current.author} />
          {:else if current.kind === 'replies'}
            <RepliesSlide {analysis} />
          {:else if current.kind === 'leftOnRead'}
            <LeftOnReadSlide {analysis} />
          {:else if current.kind === 'mood' && mood}
            <MoodSlide {mood} />
          {:else if current.kind === 'award'}
            <AwardSlide award={current.award} position={current.index + 1} count={current.count} />
          {:else}
            <OutroSlide {analysis} onreplay={restart} onanother={onclose} />
          {/if}
        </section>
      {/if}
    {/key}

    <header class="chrome" style:--ink={theme.ink}>
      <ol class="progress">
        {#each { length: slides.length }, i (i)}
          <li>
            <span style:transform="scaleX({i < index ? 1 : i === index ? elapsed / duration : 0})"
            ></span>
          </li>
        {/each}
      </ol>
      <div class="controls">
        <button
          type="button"
          onpointerdown={stop}
          onclick={() => (manualPause = !manualPause)}
          aria-label={manualPause ? t('story.play') : t('story.pause')}
          aria-pressed={manualPause}
        >
          {#if manualPause}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {:else}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
            </svg>
          {/if}
        </button>
        <button
          type="button"
          onpointerdown={stop}
          onclick={toggleSound}
          aria-label={soundOn ? t('story.soundOff') : t('story.soundOn')}
          aria-pressed={!soundOn}
        >
          {#if soundOn}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path
                d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          {:else}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              <path
                d="M16 9l5 6M21 9l-5 6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          {/if}
        </button>
        <button type="button" onpointerdown={stop} onclick={onclose} aria-label={t('story.close')}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" />
          </svg>
        </button>
      </div>
    </header>
  </div>
</div>

<style>
  .story {
    position: fixed;
    inset: 0;
    /* Above everything on the landing page it is opened from. */
    z-index: 10;
    display: grid;
    place-items: center;
    background: var(--night);
  }

  .frame {
    position: relative;
    /* Full screen on phones; a 9:16 column on wider screens. */
    width: min(100vw, calc(100dvh * 9 / 16));
    height: 100dvh;
    overflow: hidden;
    container-type: size;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  .slide {
    position: absolute;
    inset: 0;
    z-index: 1;
    overflow: hidden;
    background: var(--bg);
    color: var(--ink);
  }

  .chrome {
    position: absolute;
    inset: 0 0 auto;
    z-index: 2;
    padding: 3cqw 4cqw 0;
    color: var(--ink);
  }

  .progress {
    display: flex;
    gap: 1cqw;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .progress li {
    flex: 1;
    height: 0.8cqw;
    min-height: 3px;
    border-radius: 99px;
    background: color-mix(in srgb, currentColor 28%, transparent);
    overflow: hidden;
  }

  .progress span {
    display: block;
    height: 100%;
    background: currentColor;
    transform-origin: left;
  }

  .controls {
    display: flex;
    justify-content: flex-end;
    gap: 1cqw;
    margin-top: 2cqw;
  }

  .controls button {
    display: grid;
    place-items: center;
    width: max(40px, 10cqw);
    height: max(40px, 10cqw);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .controls button:focus-visible {
    outline: 3px solid currentColor;
    outline-offset: 2px;
  }

  .controls svg {
    width: 55%;
    fill: currentColor;
  }
</style>
