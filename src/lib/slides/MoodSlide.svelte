<script lang="ts">
  import { formatPercent } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { MoodResult, MoodState } from '../mood';
  import { MAX_ROWS } from './build';
  import { fit, splitChars, timeline } from './motion.svelte';

  let { mood }: { mood: MoodState } = $props();

  const progress = $derived(
    mood.status === 'download' || mood.status === 'classify' ? mood.share : 0,
  );
  const result = $derived<MoodResult | null>(mood.status === 'done' ? mood.mood : null);
  const hasWinners = $derived(Boolean(result?.mostPositive || result?.mostDramatic));
  const rows = $derived(result?.authors.slice(0, MAX_ROWS) ?? []);
  // Chat messages are mostly neutral, so scores sit near zero: scale bars to the group's extreme.
  const extreme = $derived(Math.max(1e-6, ...rows.map((r) => Math.abs(r.positivity))));

  // Runs when the results appear, which can be well after the slide itself.
  const animate = timeline((tl, root) => {
    root.querySelectorAll('.display').forEach((el, i) => {
      tl.from(
        splitChars(el),
        { yPercent: 110, duration: 0.7, ease: 'power4.out', stagger: 0.03 },
        i * 0.5,
      );
    });
    tl.from('.note', { opacity: 0, duration: 0.5, stagger: 0.2 }, 0.4).from(
      '.meter span',
      { scaleX: 0, duration: 1, ease: 'expo.out', stagger: 0.08 },
      0.9,
    );
  });
</script>

<div class="content">
  <h2 class="title">{t('mood.title')}</h2>

  {#if mood.status === 'download' || mood.status === 'classify'}
    <p class="body" role="status">
      {t(mood.status === 'download' ? 'mood.downloading' : 'mood.reading', {
        p: formatPercent(progress, i18n.locale),
      })}
    </p>
    <div class="track"><span style:transform="scaleX({progress})"></span></div>
  {:else if mood.status === 'error'}
    <p class="body">{t('mood.failed')}</p>
  {:else if result && hasWinners}
    <div class="results" {@attach animate}>
      {#if result.mostPositive}
        <div>
          <p class="small">{t('mood.positive')}</p>
          <p class="display" {@attach fit}>{result.mostPositive}</p>
          <p class="small note">{t('mood.positiveNote')}</p>
        </div>
      {/if}
      {#if result.mostDramatic}
        <div>
          <p class="small">{t('mood.drama')}</p>
          <p class="display" {@attach fit}>{result.mostDramatic}</p>
          <p class="small note">{t('mood.dramaNote')}</p>
        </div>
      {/if}
      <div>
        <p class="small note">{t('mood.scale')}</p>
        <ol class="rows">
          {#each rows as person (person.author)}
            <li class="row">
              <span class="name">{person.author}</span>
              <!-- Positivity from -1 to 1, drawn from the centre line. -->
              <span class="meter" aria-hidden="true">
                <span
                  class:gloomy={person.positivity < 0}
                  style:width="{(Math.abs(person.positivity) / extreme) * 50}%"
                  style:left={person.positivity < 0
                    ? `${50 - (Math.abs(person.positivity) / extreme) * 50}%`
                    : '50%'}
                ></span>
              </span>
            </li>
          {/each}
        </ol>
      </div>
    </div>
  {:else}
    <p class="body">{t('mood.notEnough')}</p>
  {/if}
</div>

<style>
  .results {
    display: grid;
    gap: 5cqw;
  }

  .display {
    font-size: calc(10cqw * var(--fit, 1));
  }

  .track {
    height: 2.6cqw;
    border-radius: 99px;
    background: color-mix(in srgb, var(--ink) 25%, transparent);
    overflow: hidden;
  }

  .track span {
    display: block;
    height: 100%;
    background: var(--ink);
    transform-origin: left;
    transition: transform 0.3s ease-out;
  }

  .row {
    grid-template-columns: 2fr 3fr;
    align-items: center;
    font-size: 4.6cqw;
  }

  .meter {
    position: relative;
    height: 2.6cqw;
    border-left: 0.4cqw solid transparent;
    background: linear-gradient(var(--ink), var(--ink)) center / 0.4cqw 100% no-repeat;
  }

  .meter span {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: 99px;
    background: var(--ink);
    transform-origin: left;
  }

  .meter span.gloomy {
    opacity: 0.5;
    transform-origin: right;
  }
</style>
