<script lang="ts">
  import { formatDuration } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { Analysis } from '../worker';
  import { MAX_ROWS, repliers } from './build';
  import { timeline } from './motion.svelte';

  let { analysis }: { analysis: Analysis } = $props();

  const rows = $derived(repliers(analysis.stats.authors).slice(0, MAX_ROWS));
  const slowest = $derived(Math.max(1, ...rows.map((r) => r.medianReplyMs ?? 0)));

  // Bars grow at a speed matching each person's reply time: the fastest finishes first.
  const animate = timeline((tl) => {
    tl.from('.title, .small', { opacity: 0, y: 16, duration: 0.5, stagger: 0.1 });
    rows.forEach((r, i) => {
      const share = (r.medianReplyMs ?? 0) / slowest;
      tl.from(
        `.row:nth-child(${i + 1}) .bar`,
        { scaleX: 0, duration: 0.6 + share * 1.6, ease: 'power2.out' },
        0.4,
      );
      tl.from(
        `.row:nth-child(${i + 1}) .value`,
        { opacity: 0, duration: 0.3 },
        0.4 + 0.6 + share * 1.6,
      );
    });
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="title">{t('replies.title')}</h2>
  <p class="small">{t('replies.note')}</p>
  <ol class="rows">
    {#each rows as person (person.author)}
      <li class="row">
        <span class="name">{person.author}</span>
        <span class="value">{formatDuration(person.medianReplyMs ?? 0, i18n.locale)}</span>
        <span class="bar" style:width="{((person.medianReplyMs ?? 0) / slowest) * 100}%"></span>
      </li>
    {/each}
  </ol>
</div>
