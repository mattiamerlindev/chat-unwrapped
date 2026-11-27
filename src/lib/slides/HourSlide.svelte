<script lang="ts">
  import { formatHour, formatWeekday } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const { stats } = $derived(analysis);
  const peak = $derived(stats.busiestHour ?? 0);
  const max = $derived(Math.max(1, ...stats.hours));

  const INNER = 14;
  const REACH = 32;

  const animate = timeline((tl) => {
    // Hands grow outward from the inner ring, rippling around the dial from the peak hour.
    tl.from('.hand', {
      attr: { y: -INNER, height: 0 },
      duration: 0.7,
      ease: 'back.out(2.2)',
      stagger: { each: 0.035, from: peak },
    })
      .from('.peak', { scale: 0.6, opacity: 0, duration: 0.6, ease: 'back.out(3)' }, 0.5)
      .from('.body', { opacity: 0, duration: 0.6 }, 1.2);
  });
</script>

<div class="content" {@attach animate}>
  <!-- A 24-hour dial: midnight at the top, one hand per hour, length by activity. -->
  <svg class="dial" viewBox="-50 -50 100 100" aria-hidden="true">
    <circle class="ring" r={INNER - 3} />
    {#each [0, 6, 12, 18] as hour (hour)}
      <text
        class="tick"
        x={Math.sin((hour / 24) * 2 * Math.PI) * (INNER - 8)}
        y={-Math.cos((hour / 24) * 2 * Math.PI) * (INNER - 8)}
      >
        {hour}
      </text>
    {/each}
    {#each stats.hours as count, hour (hour)}
      <g transform="rotate({hour * 15})">
        <rect
          class="hand"
          class:top={hour === peak}
          x="-1.7"
          y={-INNER - Math.max(1.5, (count / max) * REACH)}
          width="3.4"
          height={Math.max(1.5, (count / max) * REACH)}
          rx="1.7"
        />
      </g>
    {/each}
  </svg>
  <p class="title">{t('hour.title')}</p>
  <p class="huge peak">{formatHour(peak, i18n.locale)}</p>
  {#if stats.busiestWeekday !== null}
    <p class="body">{t('hour.day', { day: formatWeekday(stats.busiestWeekday, i18n.locale) })}</p>
  {/if}
</div>

<style>
  .dial {
    width: 78cqw;
    margin: 0 auto auto;
    overflow: visible;
  }

  .ring {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.6;
    opacity: 0.5;
  }

  .tick {
    fill: var(--ink);
    font-size: 3.6px;
    font-weight: 700;
    text-anchor: middle;
    dominant-baseline: central;
  }

  .hand {
    fill: var(--ink);
    opacity: 0.35;
  }

  .hand.top {
    opacity: 1;
  }

  .peak {
    transform-origin: left bottom;
  }
</style>
