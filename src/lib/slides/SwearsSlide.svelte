<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { MAX_ROWS } from './build';
  import { countUp, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const { stats } = $derived(analysis);
  const rows = $derived(stats.topSwears.slice(0, MAX_ROWS));
  const max = $derived(rows[0]?.count ?? 1);

  const animate = timeline((tl, root) => {
    tl.from('.title', { scale: 1.4, opacity: 0, duration: 0.5, ease: 'back.out(2)' })
      .from('.bar', { scaleX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }, 0.3)
      // A shake on the winner, like a bleep that came too late.
      .to('.row:first-child .name', { x: 6, duration: 0.05, repeat: 7, yoyo: true }, 1.1)
      .from('.small', { opacity: 0, duration: 0.5 }, 1.4);
    root.querySelectorAll('.value').forEach((el, i) => {
      countUp(tl, el, rows[i]?.count ?? 0, (n) => formatNumber(n, i18n.locale), 0.3 + i * 0.1);
    });
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('swears.title')}</h2>
  <ol class="rows">
    {#each rows as swear (swear.value)}
      <li class="row">
        <span class="name">{swear.value}</span>
        <span class="value">{formatNumber(swear.count, i18n.locale)}</span>
        <span class="bar" style:width="{(swear.count / max) * 100}%"></span>
      </li>
    {/each}
  </ol>
  <p class="small">{t('swears.total', { n: formatNumber(stats.swears, i18n.locale) })}</p>
</div>

<style>
  .row:first-child {
    font-size: 8cqw;
    font-weight: 800;
  }

  .name {
    display: inline-block;
  }
</style>
