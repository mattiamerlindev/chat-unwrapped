<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { MAX_ROWS } from './build';
  import { countUp, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const rows = $derived(
    analysis.stats.authors
      .filter((a) => a.leftOnRead > 0)
      .sort((a, b) => b.leftOnRead - a.leftOnRead)
      .slice(0, MAX_ROWS),
  );

  const animate = timeline((tl, root) => {
    tl.from('.title, .small', { opacity: 0, y: 16, duration: 0.5, stagger: 0.1 });
    // The double ticks draw in, like a message turning to "read".
    tl.from(
      '.ticks path',
      { strokeDashoffset: 24, duration: 0.5, ease: 'power2.out', stagger: 0.08 },
      0.4,
    );
    root.querySelectorAll('.value').forEach((el, i) => {
      countUp(tl, el, rows[i]?.leftOnRead ?? 0, (n) => formatNumber(n, i18n.locale), 0.6 + i * 0.1);
    });
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('leftOnRead.title')}</h2>
  <p class="small">{t('leftOnRead.note')}</p>
  <ol class="rows">
    {#each rows as person (person.author)}
      <li class="row">
        <span class="name">
          <svg class="ticks" viewBox="0 0 28 16" aria-hidden="true">
            <path d="M2 9l4 4L15 3" />
            <path d="M11 11l2 2L24 3" />
          </svg>
          {person.author}
        </span>
        <span class="value">{formatNumber(person.leftOnRead, i18n.locale)}</span>
      </li>
    {/each}
  </ol>
</div>

<style>
  .rows {
    gap: 4.5cqw;
  }

  .row {
    font-size: 6.5cqw;
  }

  .ticks {
    width: 1.5em;
    margin-right: 0.3em;
    vertical-align: -0.05em;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 24;
  }
</style>
