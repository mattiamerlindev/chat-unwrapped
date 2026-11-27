<script lang="ts">
  import { i18n, t, toggleLocale } from '../i18n/locale.svelte';
  import { canShareFiles, cardFileName, cardModel, renderCard, shareOrDownload } from '../share';
  import type { Analysis } from '../worker';
  import { fit, splitChars, timeline } from './motion.svelte';

  let {
    analysis,
    onreplay,
    onanother,
  }: { analysis: Analysis; onreplay: () => void; onanother: () => void } = $props();

  // Rendered ahead of the tap: Safari only opens the share sheet right after a user gesture.
  let card = $state<Blob | null>(null);
  $effect(() => {
    const model = cardModel(analysis, i18n.locale);
    let current = true;
    card = null;
    renderCard(model).then((blob) => {
      if (current) card = blob;
    });
    return () => {
      current = false;
    };
  });

  const canShare = canShareFiles();

  function share() {
    if (card) shareOrDownload(card, cardFileName(analysis.name), analysis.name ?? t('app.title'));
  }

  const animate = timeline((tl, root) => {
    tl.from(splitChars(root.querySelector('.display')), {
      yPercent: 110,
      duration: 0.8,
      ease: 'power4.out',
      stagger: 0.04,
    })
      .from('.body', { opacity: 0, duration: 0.5 })
      .from('.actions > *', {
        y: 30,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: 'back.out(2)',
      });
  });

  // Buttons must not start the player's tap or hold handling.
  const stop = (event: Event) => event.stopPropagation();
</script>

<div class="content" {@attach animate}>
  <h2 class="display" {@attach fit}>{t('outro.title')}</h2>
  <p class="body">{t('outro.note')}</p>
  <div class="actions" role="group" onpointerdown={stop}>
    <button type="button" class="primary" onclick={share} disabled={!card} aria-busy={!card}>
      {#if !card}
        {t('outro.preparing')}
      {:else}
        {canShare ? t('outro.share') : t('outro.download')}
      {/if}
    </button>
    <button type="button" onclick={onreplay}>{t('outro.replay')}</button>
    <button type="button" onclick={onanother}>{t('outro.another')}</button>
    <button type="button" class="link" onclick={toggleLocale}>{t('lang.switch')}</button>
  </div>
</div>

<style>
  .display {
    font-size: calc(18cqw * var(--fit, 1));
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 3cqw;
    margin-top: 4cqw;
  }

  button {
    min-height: 44px;
    padding: 3cqw 5.5cqw;
    border: 0.6cqw solid var(--ink);
    border-radius: 99px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 4.6cqw;
    font-weight: 700;
    cursor: pointer;
  }

  .primary {
    background: var(--ink);
    color: var(--bg);
  }

  button:disabled {
    cursor: progress;
    opacity: 0.7;
  }

  .link {
    padding-inline: 0;
    border-color: transparent;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  button:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 3px;
  }
</style>
