<script lang="ts">
  import { formatNumber } from '../i18n';
  import { i18n, t } from '../i18n/locale.svelte';
  import type { AuthorStats } from '../stats';
  import { fit, splitChars, timeline } from './motion.svelte';

  let { author }: { author: AuthorStats } = $props();

  const words = $derived(author.topWords.slice(0, 3));
  const emoji = $derived(author.topEmoji.slice(0, 3));

  const animate = timeline((tl, root) => {
    tl.from(splitChars(root.querySelector('.display')), {
      yPercent: 110,
      duration: 0.7,
      ease: 'power4.out',
      stagger: 0.03,
    })
      .from('.word', { xPercent: -110, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, 0.4)
      .from(
        '.emoji',
        {
          scale: 0,
          rotate: () => (Math.random() - 0.5) * 90,
          duration: 0.9,
          ease: 'elastic.out(1, 0.4)',
          stagger: 0.12,
        },
        0.9,
      )
      .from('.small', { opacity: 0, duration: 0.5 }, 1.4);
  });
</script>

<div class="content" {@attach animate}>
  <h2 class="display" {@attach fit}>{author.author}</h2>
  {#if words.length > 0}
    <div>
      <p class="small">{t('member.words')}</p>
      <ol class="words">
        {#each words as word (word.value)}
          <li {@attach fit}><span class="word">{word.value}</span></li>
        {/each}
      </ol>
    </div>
  {/if}
  {#if emoji.length > 0}
    <div>
      <p class="small">{t('member.emoji')}</p>
      <p class="emojis">
        {#each emoji as e (e.value)}
          <span class="emoji">{e.value}</span>
        {/each}
      </p>
    </div>
  {/if}
  <p class="small">
    {t('member.totals', {
      m: formatNumber(author.messages, i18n.locale),
      w: formatNumber(author.words, i18n.locale),
    })}
  </p>
</div>

<style>
  .words {
    margin: 1cqw 0 0;
    padding: 0;
    list-style: none;
    font-size: 10cqw;
    font-weight: 750;
    line-height: 1;
    letter-spacing: -0.03em;
  }

  .words li {
    overflow: hidden;
    font-size: calc(1em * var(--fit, 1));
  }

  .word {
    display: inline-block;
  }

  .emojis {
    display: flex;
    gap: 3cqw;
    margin-top: 1cqw;
    font-size: 13cqw;
    line-height: 1;
  }

  .emoji {
    display: inline-block;
  }
</style>
