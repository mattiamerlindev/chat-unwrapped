import { SHAPES, shapePath } from '../slides/shape';
import { ellipsize, fitLines, type Measure } from './layout';
import type { CardModel } from './model';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

const PAD = 88;
const INNER = CARD_WIDTH - PAD * 2;
/** Content lives between the bubble and the footer. */
const TOP = 330;
const BOTTOM = CARD_HEIGHT - 150;
const FAMILY = '"Bricolage Grotesque Variable", system-ui, sans-serif';

// Same palette as app.css; canvas cannot read CSS custom properties.
const C = {
  grape: '#3a1c71',
  tangerine: '#ff7a1a',
  pink: '#ff9ecf',
  mint: '#7cf2c4',
  sky: '#3d7bff',
  butter: '#ffe14d',
  night: '#1b0b33',
  paper: '#fff8ee',
};
const CHIP_COLORS = [C.butter, C.mint, C.pink, C.sky];

const font = (size: number, weight: number) => `${weight} ${size}px ${FAMILY}`;

/** A vertical slice of the card: its height is known before it is drawn at `top`. */
interface Block {
  height: number;
  gapBefore: number;
  draw: (top: number) => void;
}

/** Draws the share card and returns it as a PNG. */
export async function renderCard(card: CardModel): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');

  // Load the glyph subsets the card actually uses before measuring anything.
  const sample = JSON.stringify(card);
  await Promise.all([800, 650, 500].map((w) => document.fonts.load(font(40, w), sample)));

  const measureAt =
    (weight: number): Measure =>
    (value, size) => {
      ctx.font = font(size, weight);
      return ctx.measureText(value).width;
    };
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    weight: number,
    color: string,
    align: CanvasTextAlign = 'left',
  ) => {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };

  const blocks: Block[] = [];

  if (card.period) {
    blocks.push({
      height: 56,
      gapBefore: 20,
      draw: (top) => text(card.period, PAD, top + 42, 44, 650, C.paper),
    });
  }

  const totalSize = Math.min(190, (INNER * 1.6) / Math.max(1, card.total.length));
  blocks.push({
    height: totalSize * 0.76 + 66,
    gapBefore: 48,
    draw: (top) => {
      text(card.total, PAD - 6, top + totalSize * 0.76, totalSize, 800, C.butter);
      text(card.totalLabel, PAD, top + totalSize * 0.76 + 56, 42, 650, C.paper);
    },
  });

  if (card.facts.length > 0) {
    const column = INNER / card.facts.length;
    blocks.push({
      height: 96,
      gapBefore: 44,
      draw: (top) =>
        card.facts.forEach((fact, i) => {
          const x = PAD + i * column;
          text(
            ellipsize(measureAt(800), fact.value, 48, column - 24),
            x,
            top + 44,
            48,
            800,
            C.paper,
          );
          text(
            ellipsize(measureAt(500), fact.label, 30, column - 24),
            x,
            top + 86,
            30,
            500,
            C.paper,
          );
        }),
    });
  }

  const rows = [
    ...card.rows,
    ...(card.others ? [{ name: card.others.label, value: card.others.value, share: 0 }] : []),
  ];
  const ROW = 64;
  blocks.push({
    height: 64 + rows.length * ROW,
    gapBefore: 60,
    draw: (top) => {
      text(card.rowsTitle, PAD, top + 40, 40, 800, C.paper);
      rows.forEach((row, i) => {
        const baseline = top + 64 + i * ROW + 36;
        const valueWidth = measureAt(650)(row.value, 36);
        const name = ellipsize(measureAt(650), row.name, 36, INNER - valueWidth - 32);
        text(name, PAD, baseline, 36, 650, C.paper);
        text(row.value, PAD + INNER, baseline, 36, 650, C.paper, 'right');
        if (row.share > 0) {
          ctx.fillStyle = C.butter;
          ctx.beginPath();
          ctx.roundRect(PAD, baseline + 12, Math.max(12, INNER * row.share), 10, 5);
          ctx.fill();
        }
      });
    },
  });

  if (card.awards.length > 0) {
    const gap = 16;
    const chipW = (INNER - gap) / 2;
    const chipH = 104;
    const chipRows = Math.ceil(card.awards.length / 2);
    blocks.push({
      height: 64 + chipRows * (chipH + gap) - gap,
      gapBefore: 56,
      draw: (top) => {
        text(card.awardsTitle, PAD, top + 40, 40, 800, C.paper);
        card.awards.forEach((award, i) => {
          const x = PAD + (i % 2) * (chipW + gap);
          const y = top + 64 + Math.floor(i / 2) * (chipH + gap);
          ctx.fillStyle = CHIP_COLORS[i % CHIP_COLORS.length] ?? C.butter;
          ctx.beginPath();
          // Squared bottom-left corner: a chat bubble's tail.
          ctx.roundRect(x, y, chipW, chipH, [32, 32, 32, 6]);
          ctx.fill();
          // Shrink long titles before resorting to an ellipsis.
          const title = fitLines(measureAt(800), award.title, chipW - 52, 1, 32, 24);
          text(title.lines[0] ?? '', x + 26, y + 44, title.size, 800, C.night);
          text(
            ellipsize(measureAt(500), award.winner, 28, chipW - 52),
            x + 26,
            y + 82,
            28,
            500,
            C.night,
          );
        });
      },
    });
  }

  // The group name gets whatever height the other sections leave, on one or two lines.
  const rest = blocks.reduce((sum, b) => sum + b.height + b.gapBefore, 0);
  const budget = BOTTOM - TOP - rest;
  const lineHeight = 0.92;
  let title = fitLines(measureAt(800), card.name, INNER, 2, 132, 56);
  const titleHeight = (t: typeof title) => t.size * (lineHeight * t.lines.length + 0.1);
  if (titleHeight(title) > budget) {
    title = fitLines(measureAt(800), card.name, INNER, 1, 132, 56);
  }
  blocks.unshift({
    height: titleHeight(title),
    gapBefore: 0,
    draw: (top) =>
      title.lines.forEach((line, i) =>
        text(line, PAD, top + title.size * (0.8 + i * lineHeight), title.size, 800, C.paper),
      ),
  });

  ctx.fillStyle = C.grape;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // The speech bubble from the story, cropped by the top-right corner.
  ctx.save();
  ctx.translate(580, -290);
  ctx.scale(6.2, 6.2);
  ctx.fillStyle = C.tangerine;
  ctx.fill(new Path2D(shapePath(SHAPES.bubble)));
  ctx.restore();

  ctx.textBaseline = 'alphabetic';
  text(card.brand, PAD, 128, 34, 650, C.paper);

  // Small groups leave room to spare: split it above and below the content.
  const total = blocks.reduce((sum, b) => sum + b.height + b.gapBefore, 0);
  let y = TOP + Math.max(0, (BOTTOM - TOP - total) / 2);
  for (const block of blocks) {
    y += block.gapBefore;
    block.draw(y);
    y += block.height;
  }

  text(card.footer, CARD_WIDTH / 2, CARD_HEIGHT - 64, 28, 500, C.paper, 'center');

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))),
      'image/png',
    ),
  );
}
