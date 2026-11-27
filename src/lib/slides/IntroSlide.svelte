<script lang="ts">
  import { formatMonthYear } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { fit, splitChars, timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const { stats } = $derived(analysis);
  const name = $derived(analysis.name ?? t('intro.fallbackName'));
  const period = $derived(
    stats.firstMessageAt && stats.lastMessageAt
      ? `${formatMonthYear(stats.firstMessageAt, i18n.locale)} – ${formatMonthYear(stats.lastMessageAt, i18n.locale)}`
      : '',
  );
  const people = $derived(stats.authors.length);

  const animate = timeline((tl, root) => {
    tl.from(splitChars(root.querySelector('.display')), {
      yPercent: 115,
      rotate: 8,
      duration: 0.9,
      ease: 'power4.out',
      stagger: 0.035,
    })
      .from(
        '.period',
        { clipPath: 'inset(0 100% 0 0)', duration: 0.8, ease: 'power2.inOut' },
        '-=0.4',
      )
      .from('.body', { opacity: 0, duration: 0.6 }, '-=0.2');
  });
</script>

<div class="content" {@attach animate}>
  <h1 class="display" class:long={name.length > 16} {@attach fit}>{name}</h1>
  <p class="title period">{period}</p>
  <p class="body">{people === 2 ? t('intro.pair') : t('intro.people', { n: people })}</p>
</div>

<style>
  .display {
    font-size: calc(19cqw * var(--fit, 1));
  }

  .display.long {
    font-size: calc(12cqw * var(--fit, 1));
  }
</style>
