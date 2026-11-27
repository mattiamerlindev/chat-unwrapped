<script lang="ts">
  import { onMount } from 'svelte';
  import { analyzeMood, type MoodState } from './lib/mood';
  import Story from './lib/slides/Story.svelte';
  import type { Analysis } from './lib/worker';

  let {
    analysis,
    file,
    moodOptIn,
    onclose,
  }: { analysis: Analysis; file: File; moodOptIn: boolean; onclose: () => void } = $props();

  let mood = $state<MoodState | null>(null);

  // The sentiment model is only fetched when the visitor opted in on the landing page.
  onMount(() => {
    if (!moodOptIn) return;
    mood = { status: 'download', share: 0 };
    return analyzeMood(file, (event) => {
      mood =
        event.type === 'done'
          ? { status: 'done', mood: event.mood }
          : event.type === 'error'
            ? { status: 'error' }
            : { status: event.type, share: event.share };
    });
  });
</script>

<Story {analysis} {mood} {onclose} />
