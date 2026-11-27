<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { MAX_ROWS } from './build';
  import { countUp, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const top = $derived(analysis.stats.authors.slice(0, MAX_ROWS));
  const max = $derived(top[0]?.messages ?? 1);

  const animate = timeline((tl, root) => {
    tl.from('.title', { yPercent: 60, opacity: 0, duration: 0.6, ease: 'power3.out' });
    tl.from('.bar', { scaleX: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0.3);
    root.querySelectorAll('.value').forEach((el, i) => {
      countUp(tl, el, top[i]?.messages ?? 0, (n) => formatNumber(n, i18n.locale), 0.3 + i * 0.12);
    });
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('leaderboard.title')}</h2>
  <ol class="rows">
    {#each top as person (person.author)}
      <li class="row">
        <span class="name">{person.author}</span>
        <span class="value">{formatNumber(person.messages, i18n.locale)}</span>
        <span class="bar" style:width="{(person.messages / max) * 100}%"></span>
      </li>
    {/each}
  </ol>
</div>
