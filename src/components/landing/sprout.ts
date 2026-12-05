/*
 * The hero's picture: a sprout putting out its first leaves (an idea becoming a company), drawn on a
 * canvas. The riso stage prints it from greyscale, dark ink on white; the stem leaves the bottom edge
 * at x = 0.69 of the width, where the shader carries it on down the page.
 */

const W = 1280;
const H = 720;

type Pt = { x: number; y: number };
/** Ink cover, 0 (bare paper) to 1 (solid), to a fill colour. */
export type Shade = (cover: number) => string;

/** Greyscale for the riso stage: the shader reads cover back from the red channel. */
const grey: Shade = cover => {
  const v = Math.round(255 * (0.855 - 0.68 * cover));
  return `rgb(${v},${v},${v})`;
};

const along = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => ({
  x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t ** 2 * p1.x,
  y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t ** 2 * p1.y
});

function leaf(ctx: CanvasRenderingContext2D, base: Pt, tip: Pt, width: number, shade: Shade) {
  const len = Math.hypot(tip.x - base.x, tip.y - base.y);
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(Math.atan2(tip.y - base.y, tip.x - base.x));

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.22, -width, len * 0.72, -width * 0.86, len, 0);
  ctx.bezierCurveTo(len * 0.7, width * 0.72, len * 0.28, width * 0.86, 0, 0);
  const fill = ctx.createLinearGradient(0, 0, len, 0);
  fill.addColorStop(0, shade(0.96));
  fill.addColorStop(0.55, shade(0.72));
  fill.addColorStop(1, shade(0.4));
  ctx.fillStyle = fill;
  ctx.fill();

  // The midrib and side veins are where the ink thins out.
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(0.14);
  ctx.lineWidth = Math.max(3, width * 0.05);
  ctx.beginPath();
  ctx.moveTo(len * 0.05, 0);
  ctx.quadraticCurveTo(len * 0.5, -width * 0.1, len * 0.93, 0);
  ctx.stroke();
  ctx.strokeStyle = shade(0.3);
  ctx.lineWidth = Math.max(2, width * 0.028);
  for (let i = 1; i <= 4; i++) {
    const x = len * 0.17 * i;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + len * 0.07, side * width * 0.34, x + len * 0.13, side * width * 0.52);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Paints the sprout at time t (seconds): it sways a little, as if in a draught from the press. */
export function paintSprout(ctx: CanvasRenderingContext2D, t: number, shade: Shade) {
  const s = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 1.3) * 0.4;

  const p0 = { x: W * 0.69, y: H + 12 };
  const c = { x: 872 + s * 8, y: 520 };
  const p1 = { x: 852 + s * 20, y: 300 };
  const budC = { x: 836 + s * 30, y: 205 };
  const bud = { x: 846 + s * 40, y: 112 };

  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(0.92);
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.quadraticCurveTo(c.x, c.y, p1.x, p1.y);
  ctx.stroke();
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.quadraticCurveTo(budC.x, budC.y, bud.x, bud.y);
  ctx.stroke();

  leaf(ctx, along(p0, c, p1, 0.6), { x: 470 + s * 26, y: 236 + s * 8 }, 104, shade);
  leaf(ctx, along(p0, c, p1, 0.84), { x: 1212 + s * 20, y: 176 - s * 6 }, 94, shade);
  leaf(ctx, along(p1, budC, bud, 0.45), { x: 736 + s * 44, y: 96 }, 34, shade);
  leaf(ctx, bud, { x: 956 + s * 54, y: 26 }, 40, shade);
}

/** The greyscale source for the riso stage, redrawn at most 30 times a second. Null without a 2D canvas. */
export function createSproutSource() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const draw = (t: number) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    paintSprout(ctx, t, grey);
  };
  draw(0);
  let last = 0;
  return {
    canvas,
    redraw(t: number) {
      if (t - last < 1 / 30) return false;
      last = t;
      draw(t);
      return true;
    }
  };
}

/**
 * Without WebGL2: the same sprout printed flat in two inks on a 2D canvas, the orange pass a hair off
 * register, sprout to the right as on the stage.
 */
export function paintSproutFallback(canvas: HTMLCanvasElement, paper: string, inkA: string, inkB: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(2, Math.round(rect.width * dpr));
  canvas.height = Math.max(2, Math.round(rect.height * dpr));
  const scale = Math.min(canvas.width / W, canvas.height / H) * 0.98;
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, canvas.width - W * scale, canvas.height - H * scale);
  ctx.globalCompositeOperation = 'multiply';
  paintSprout(ctx, 0, cover => `rgba(${rgb(inkA)},${cover})`);
  ctx.translate(9, 6);
  paintSprout(ctx, 0, cover => `rgba(${rgb(inkB)},${cover * 0.55})`);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}
