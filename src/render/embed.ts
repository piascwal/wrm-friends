/* Ce qu'on trouve dans la terre : cailloux, objets de la banque enfouis (pneus, tonneaux, voiture…),
   os, fossiles, racines, cristaux, coquillages, braises ; et les touffes qui dépassent de la surface. */
import { Rng } from '../sim/core/rng';
import type { Terrain } from '../sim/terrain/terrain';
import type { Look } from './look';

const rgb = (c: number[], k = 1, a = 1): string =>
  `rgba(${Math.round(c[0]! * k)},${Math.round(c[1]! * k)},${Math.round(c[2]! * k)},${a})`;

/** Un point bien enfoui (assez de terre au-dessus pour ne pas abîmer la surface). */
function buriedSpot(t: Terrain, rng: Rng, depth: number): { x: number; y: number } | null {
  for (let k = 0; k < 30; k++) {
    const x = rng.int(10, t.w - 10);
    const y = rng.int(10, t.h - 60);
    if (t.solid(x, y) && t.solid(x, y - depth) && t.solid(x - depth * 0.6, y) && t.solid(x + depth * 0.6, y))
      return { x, y };
  }
  return null;
}

function pebbles(ctx: CanvasRenderingContext2D, t: Terrain, look: Look, rng: Rng): void {
  const n = Math.round((t.w * t.h) / 5000);
  for (let i = 0; i < n; i++) {
    const p = buriedSpot(t, rng, 12);
    if (!p) continue;
    const r = rng.chance(0.8) ? rng.range(1.2, 3) : rng.range(3, 6);
    const k = rng.range(0.6, 1.05);
    ctx.fillStyle = rgb(look.soil.pebble, k * 0.7, 0.85);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 1.3, r, rng.range(0, 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(look.soil.pebble, k * 1.05, 0.55);
    ctx.beginPath();
    ctx.ellipse(p.x - r * 0.35, p.y - r * 0.35, r * 0.5, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Une image de la banque assombrie, comme vue à travers la terre. */
function darkened(img: HTMLImageElement, w: number, h: number, look: Look): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = rgb(look.soil.dark, 1, 0.42);
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function buried(
  ctx: CanvasRenderingContext2D,
  t: Terrain,
  look: Look,
  rng: Rng,
  imgs: HTMLImageElement[][],
): void {
  if (!imgs.length) return;
  const n = Math.round(t.w / 120);
  for (let i = 0; i < n; i++) {
    const fam = rng.pick(imgs);
    if (!fam.length) continue;
    const img = rng.pick(fam);
    const w = rng.range(26, 58);
    const h = (w * img.height) / img.width;
    const p = buriedSpot(t, rng, h + 10);
    if (!p) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rng.range(-0.9, 0.9));
    ctx.globalAlpha = 0.9;
    ctx.drawImage(darkened(img, w, h, look), -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

function bone(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = '#e9dfc6';
  ctx.strokeStyle = 'rgba(60,45,30,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(-s, -s * 0.18, s * 2, s * 0.36);
  for (const [cx, cy] of [
    [-s, -s * 0.25],
    [-s, s * 0.25],
    [s, -s * 0.25],
    [s, s * 0.25],
  ] as const) {
    ctx.moveTo(cx + s * 0.28, cy);
    ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function spiral(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 6; a += 0.2) {
    const r = (a / (Math.PI * 6)) * s;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function crystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  lava: boolean,
  rng: Rng,
): void {
  for (let i = 0; i < 3; i++) {
    const a = rng.range(-1, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = lava ? 'rgba(255,140,40,0.9)' : 'rgba(170,225,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.3, 0);
    ctx.lineTo(0, s * 0.3);
    ctx.lineTo(-s * 0.3, 0);
    ctx.fill();
    ctx.restore();
  }
}

function extras(ctx: CanvasRenderingContext2D, t: Terrain, look: Look, rng: Rng): void {
  const n = Math.round(t.w / 45);
  for (let i = 0; i < n; i++) {
    const kind = rng.pick(look.extras);
    const p = buriedSpot(t, rng, 16);
    if (!p) continue;
    if (kind === 'os') bone(ctx, p.x, p.y, rng.range(4, 8), rng.range(0, 3));
    else if (kind === 'fossile') spiral(ctx, p.x, p.y, rng.range(4, 9), rgb(look.soil.strata, 0.7, 0.9));
    else if (kind === 'coquillage') spiral(ctx, p.x, p.y, rng.range(3, 6), '#f6e7d0');
    else if (kind === 'cristal') crystal(ctx, p.x, p.y, rng.range(4, 9), look.water.lava === true, rng);
    else if (kind === 'braise') {
      ctx.fillStyle = `rgba(255,${rng.int(80, 160)},30,0.85)`;
      ctx.fillRect(p.x, p.y, rng.range(1, 3), rng.range(1, 3));
    }
  }
}

/** Racines qui descendent de la surface. */
function roots(
  ctx: CanvasRenderingContext2D,
  surface: { x: number; y: number }[],
  rng: Rng,
  look: Look,
): void {
  if (!look.extras.includes('racine')) return;
  ctx.strokeStyle = rgb(look.soil.dark, 1.3, 0.75);
  for (let i = 0; i < surface.length; i += 17) {
    if (!rng.chance(0.4)) continue;
    const s = surface[i]!;
    let x = s.x;
    let y = s.y + look.top.depth;
    ctx.lineWidth = rng.range(1, 2.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const len = rng.int(4, 9);
    for (let k = 0; k < len; k++) {
      x += rng.range(-5, 5);
      y += rng.range(3, 7);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export interface EmbedOpts {
  seed: number;
  buriedImgs: HTMLImageElement[][];
  surface: { x: number; y: number }[];
}

/** Tout ce qui est dans la terre : dessiné seulement là où il y a du sol (source-atop). */
export function paintEmbedded(ctx: CanvasRenderingContext2D, t: Terrain, look: Look, o: EmbedOpts): void {
  const rng = new Rng(o.seed ^ 0x77);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  pebbles(ctx, t, look, rng);
  buried(ctx, t, look, rng, o.buriedImgs);
  extras(ctx, t, look, rng);
  roots(ctx, o.surface, rng, look);
  ctx.restore();
}

/** Touffes d'herbe (ou de bruyère) qui dépassent de la surface. */
export function paintTufts(
  ctx: CanvasRenderingContext2D,
  surface: { x: number; y: number }[],
  look: Look,
  seed: number,
): void {
  const color = look.top.tuft;
  if (!color) return;
  const rng = new Rng(seed ^ 0x99);
  ctx.save();
  ctx.lineWidth = 1.2;
  for (const s of surface) {
    if (!rng.chance(0.35)) continue;
    ctx.strokeStyle = rng.chance(0.3) ? rgb(look.top.light) : color;
    const n = rng.int(1, 3);
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const h = rng.range(2.5, 6);
      const x = s.x + rng.range(-1.5, 1.5);
      ctx.moveTo(x, s.y + 1);
      ctx.quadraticCurveTo(x + rng.range(-1, 1), s.y - h * 0.6, x + rng.range(-2.5, 2.5), s.y - h);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Les pixels de surface (sol avec du vide au-dessus), un sur deux. */
export function surfacePixels(t: Terrain): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let x = 0; x < t.w; x += 2)
    for (let y = 1; y < t.h; y++) if (t.data[y * t.w + x] && !t.data[(y - 1) * t.w + x]) out.push({ x, y });
  return out;
}
