import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { getContext, setContext } from 'svelte';
import { prefersReducedMotion } from 'svelte/motion';

gsap.registerPlugin(SplitText);

export { gsap, SplitText };

export interface Player {
  readonly paused: boolean;
}

const PLAYER = Symbol('player');

export const providePlayer = (player: Player) => setContext(PLAYER, player);

/**
 * Returns an attachment that runs a GSAP timeline scoped to its node, follows the player's
 * pause state, and jumps straight to the end state under prefers-reduced-motion.
 * Call it during component initialisation.
 */
export function timeline(build: (tl: gsap.core.Timeline, root: HTMLElement) => void) {
  const player = getContext<Player | undefined>(PLAYER);
  return (node: HTMLElement) => {
    let tl = gsap.timeline({ paused: true });
    const ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: true });
      build(tl, node);
    }, node);
    if (prefersReducedMotion.current) tl.progress(1);
    $effect(() => {
      if (player?.paused) tl.pause();
      else if (tl.progress() < 1 && !prefersReducedMotion.current) tl.play();
    });
    return () => ctx.revert();
  };
}

/** Counts a number up inside `el`, writing it with `format`. */
export function countUp(
  tl: gsap.core.Timeline,
  el: Element | null,
  to: number,
  format: (n: number) => string,
  position?: gsap.Position,
) {
  if (!el) return;
  const state = { value: 0 };
  tl.fromTo(
    state,
    { value: 0 },
    {
      value: to,
      duration: 1.6,
      ease: 'power3.out',
      onUpdate: () => {
        el.textContent = format(Math.round(state.value));
      },
    },
    position,
  );
}

/** Splits text into characters, each masked by its word, for rise-in reveals. */
export const splitChars = (el: Element | null) =>
  el
    ? SplitText.create(el, { type: 'words,chars', mask: 'words', wordsClass: 'split-word' }).chars
    : [];

let measurer: CanvasRenderingContext2D | null = null;

/**
 * Attachment: shrinks the font just enough for the longest word to fit on one line, so words
 * are never broken mid-way ("Rompighiacci-o"). Words are measured with canvas text metrics in
 * the element's own font, because SplitText wraps letters in boxes that would wrap inside a
 * word instead of overflowing. It sets the `--fit` multiplier the slide CSS applies to its
 * font-size, rather than a pixel size: sizes are in container units, and Chrome resolves those
 * during layout, so a font-size read right after changing it can be stale.
 */
export function fit(node: HTMLElement) {
  let width = 0;
  const shrink = () => {
    const words = (node.textContent ?? '').split(/\s+/).filter(Boolean);
    measurer ??= document.createElement('canvas').getContext('2d');
    const ctx = measurer;
    if (words.length === 0 || !ctx) return;
    const style = getComputedStyle(node);
    const size = parseFloat(style.fontSize);
    const current = parseFloat(style.getPropertyValue('--fit')) || 1;
    const spacing = parseFloat(style.letterSpacing) || 0;
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    const widest = Math.max(
      ...words.map((word) => ctx.measureText(word).width + spacing * [...word].length),
    );
    // Measured on the parent: shrink-wrapped elements (the winner pill) are only as wide as
    // their text, which says nothing about the room they have.
    const parent = node.parentElement ?? node;
    const parentStyle = getComputedStyle(parent);
    const available =
      parent.clientWidth -
      parseFloat(parentStyle.paddingLeft) -
      parseFloat(parentStyle.paddingRight) -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    if (widest <= available && current >= 1) return;
    // A hair under the exact ratio absorbs kerning differences between canvas and layout.
    const next = Math.min(1, Math.max(0.35, (current * available * 0.97) / widest));
    if (Math.abs(next - current) > 0.005) node.style.setProperty('--fit', next.toFixed(3));
  };
  const observer = new ResizeObserver(([entry]) => {
    const next = entry?.contentRect.width ?? 0;
    if (next !== width) {
      width = next;
      shrink();
    }
  });
  observer.observe(node.parentElement ?? node);
  document.fonts.ready.then(shrink);
  return () => observer.disconnect();
}
