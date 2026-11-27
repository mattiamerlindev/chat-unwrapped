<script lang="ts">
  import { formatDay, formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { countUp, fit, splitChars, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const { stats } = $derived(analysis);
  const record = $derived(stats.recordDay ?? { date: '', messages: 0 });
  // The count animates inside the sentence, so the sentence is split around it.
  const [before = '', after = ''] = $derived(t('record.count', { n: '\u0000' }).split('\u0000'));

  const animate = timeline((tl, root) => {
    tl.from('.title', { opacity: 0, duration: 0.5 })
      .from(
        splitChars(root.querySelector('.display')),
        { yPercent: -120, duration: 0.7, ease: 'bounce.out', stagger: 0.025 },
        0.2,
      )
      .from('.count', { opacity: 0, duration: 0.4 }, 0.9);
    countUp(
      tl,
      root.querySelector('.number'),
      record.messages,
      (n) => formatNumber(n, i18n.locale),
      0.9,
    );
    tl.from('.streak', { opacity: 0, x: -20, duration: 0.6 }, 2);
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('record.title')}</h2>
  <p class="display" {@attach fit}>{formatDay(record.date, i18n.locale)}</p>
  <p class="body count">
    {before}<strong class="number">{formatNumber(record.messages, i18n.locale)}</strong>{after}
  </p>
  {#if stats.longestStreak && stats.longestStreak.days > 1}
    <p class="small streak">
      {t('record.streak', { n: formatNumber(stats.longestStreak.days, i18n.locale) })}
    </p>
  {/if}
</div>

<style>
  .number {
    font-weight: 800;
  }
</style>
