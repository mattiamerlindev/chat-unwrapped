<script lang="ts">
  import { timeline } from './motion.svelte';
  import { SHAPES, shapePath, type ShapeName } from './shape';

  let { shape, from }: { shape: ShapeName; from: ShapeName } = $props();

  // The shape morphs from the previous slide's outline into this slide's own.
  const animate = timeline((tl, root) => {
    tl.fromTo(
      root.querySelector('path'),
      { attr: { d: shapePath(SHAPES[from]) } },
      { attr: { d: shapePath(SHAPES[shape]) }, duration: 1.4, ease: 'elastic.out(1, 0.55)' },
    ).from(root, { rotate: -25, scale: 0.85, duration: 1.4, ease: 'power3.out' }, 0);
  });
</script>

<svg class="bubble" viewBox="0 0 100 100" aria-hidden="true" {@attach animate}>
  <path d={shapePath(SHAPES[shape])} />
</svg>

<style>
  .bubble {
    position: absolute;
    top: -14cqh;
    right: -34cqw;
    width: 118cqw;
    overflow: visible;
    fill: var(--shape);
    pointer-events: none;
  }
</style>
