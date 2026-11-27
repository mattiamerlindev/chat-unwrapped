export interface ShapeParams {
  lobes: number;
  wobble: number;
  phase: number;
  /** Angle of the speech-bubble tail in radians, clockwise from 3 o'clock (SVG y points down). */
  tail: number;
  tailSize: number;
}

// Every shape has the same number of points, so GSAP can tween one path string into another.
const POINTS = 40;
const TAIL_WIDTH = 0.2;

export const SHAPES = {
  bubble: { lobes: 3, wobble: 0.05, phase: 0, tail: 2.3, tailSize: 0.4 },
  blob: { lobes: 4, wobble: 0.09, phase: 1, tail: 0.8, tailSize: 0.3 },
  pebble: { lobes: 2, wobble: 0.12, phase: 2.2, tail: 1.6, tailSize: 0.35 },
  clover: { lobes: 5, wobble: 0.08, phase: 0.4, tail: 3.9, tailSize: 0.3 },
  burst: { lobes: 12, wobble: 0.15, phase: 0, tail: 0, tailSize: 0 },
} satisfies Record<string, ShapeParams>;

export type ShapeName = keyof typeof SHAPES;

const angleBetween = (a: number, b: number) => {
  const d = Math.abs(a - b) % (2 * Math.PI);
  return d > Math.PI ? 2 * Math.PI - d : d;
};

/** Closed, smooth path (Catmull-Rom as cubic Béziers) centred in a 100x100 box. */
export function shapePath(p: ShapeParams): string {
  const radius = 34;
  const points = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * 2 * Math.PI;
    const tail = p.tailSize * Math.exp(-((angleBetween(angle, p.tail) / TAIL_WIDTH) ** 2));
    const r = radius * (1 + p.wobble * Math.sin(p.lobes * angle + p.phase) + tail);
    return [50 + r * Math.cos(angle), 50 + r * Math.sin(angle)] as const;
  });
  const at = (i: number) => points[(i + POINTS) % POINTS] ?? [50, 50];
  const xy = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;

  let d = `M${xy(at(0))}`;
  for (let i = 0; i < POINTS; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6] as const;
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6] as const;
    d += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return `${d}Z`;
}
