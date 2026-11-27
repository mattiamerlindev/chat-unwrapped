<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { countUp, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const { stats } = $derived(analysis);
  const total = $derived(formatNumber(stats.totalMessages, i18n.locale));
  const days = $derived(
    stats.firstMessageAt && stats.lastMessageAt
      ? Math.max(1, Math.round((+stats.lastMessageAt - +stats.firstMessageAt) / 86_400_000) + 1)
      : 1,
  );
  const perDay = $derived(formatNumber(stats.totalMessages / days, i18n.locale, 1));

  const animate = timeline((tl, root) => {
    countUp(tl, root.querySelector('.huge'), stats.totalMessages, (n) =>
      formatNumber(n, i18n.locale),
    );
    tl.from('.label', { yPercent: 100, opacity: 0, duration: 0.6, ease: 'back.out(2)' }, 0.3).from(
      '.body',
      { opacity: 0, duration: 0.6 },
      1.2,
    );
  });
</script>

<div class="content" {@attach animate}>
  <!-- Long numbers shrink so they never overflow the frame. -->
  <p class="huge" style:font-size="min(30cqw, {150 / total.length}cqw)">{total}</p>
  <p class="title label">{t('total.label')}</p>
  <p class="body">{t('total.perDay', { n: perDay })}</p>
</div>
