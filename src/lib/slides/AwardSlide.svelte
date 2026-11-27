<script lang="ts">
  import { awardCopy, type Award } from '../awards';
  import { i18n, t } from '../i18n/locale.svelte';
  import { fit, splitChars, timeline } from './motion.svelte';

  let { award, position, count }: { award: Award; position: number; count: number } = $props();

  const copy = $derived(awardCopy(award, i18n.locale));

  const animate = timeline((tl, root) => {
    tl.from('.small', { opacity: 0, duration: 0.4 })
      .from(
        splitChars(root.querySelector('.display')),
        { yPercent: 120, scale: 1.6, duration: 0.6, ease: 'back.out(2)', stagger: 0.03 },
        0.15,
      )
      .from(
        '.winner',
        { scale: 0, rotate: -12, duration: 0.8, ease: 'elastic.out(1, 0.5)' },
        '-=0.1',
      )
      .from('.body', { opacity: 0, y: 12, duration: 0.5 }, '-=0.4');
  });
</script>

<div class="content" {@attach animate}>
  <p class="small">{t('award.position', { i: position, n: count })}</p>
  <h2 class="display" {@attach fit}>{copy.title}</h2>
  <p class="title winner" {@attach fit}>{award.author}</p>
  <p class="body">{copy.explanation}</p>
</div>

<style>
  .winner {
    justify-self: start;
    align-self: flex-start;
    padding: 1.5cqw 4cqw 2cqw;
    border-radius: 6cqw 6cqw 6cqw 1cqw;
    background: var(--ink);
    color: var(--bg);
    max-width: 100%;
    white-space: nowrap;
    transform-origin: left bottom;
  }
</style>
