import { mount, unmount } from 'svelte';
import './styles/slides.css';
import StoryShell from './StoryShell.svelte';
import type { Analysis } from './lib/worker';

interface StoryOptions {
  analysis: Analysis;
  file: File;
  /** Whether the visitor opted in to the mood model on the landing page. */
  mood: boolean;
  onclose: () => void;
}

/** Plays the story full screen over the landing page. Loaded only after a chat is chosen. */
export function openStory({ analysis, file, mood, onclose }: StoryOptions) {
  const target = document.createElement('div');
  document.body.append(target);
  const app = mount(StoryShell, {
    target,
    props: {
      analysis,
      file,
      moodOptIn: mood,
      onclose: () => {
        void unmount(app);
        target.remove();
        onclose();
      },
    },
  });
}
