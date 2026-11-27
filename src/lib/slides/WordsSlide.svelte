<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { MAX_ROWS } from './build';
  import { countUp, fit, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const words = $derived(analysis.stats.topWords.slice(0, MAX_ROWS));

  const animate = timeline((tl, root) => {
    tl.from('.title', { yPercent: 60, opacity: 0, duration: 0.5, ease: 'power3.out' }).from(
      '.word',
      { yPercent: 110, duration: 0.7, ease: 'power4.out', stagger: 0.12 },
      0.2,
    );
    root.querySelectorAll('.count').forEach((el, i) => {
      countUp(tl, el, words[i]?.count ?? 0, (n) => formatNumber(n, i18n.locale), 0.4 + i * 0.12);
    });
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('words.title')}</h2>
  <ol class="list">
    {#each words as word (word.value)}
      <li {@attach fit}>
        <span class="word">{word.value}</span>
        <span class="count">{formatNumber(word.count, i18n.locale)}</span>
      </li>
    {/each}
  </ol>
</div>

<style>
  .list {
    display: grid;
    gap: 1cqw;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 3cqw;
    overflow: hidden;
    font-size: calc(12cqw * var(--fit, 1));
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.035em;
  }

  /* The top word leads; the rest step down. */
  li:not(:first-child) {
    font-size: calc(9cqw * var(--fit, 1));
    font-weight: 700;
  }

  .word {
    display: inline-block;
  }

  .count {
    font-size: 4.6cqw;
    font-weight: 600;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }
</style>
