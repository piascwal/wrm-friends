/* Peinture du sol pixel par pixel : terre marbrée, strates ondulées, grain, couche de surface
   (herbe, neige, sable…) d'épaisseur variable, dessous des surplombs assombris, contours. */
import { fbm2, noise2 } from '../sim/core/noise';
import type { Terrain } from '../sim/terrain/terrain';
import type { Look, RGB } from './look';

const CELL = 8;

/** Bruit grossier précalculé (une valeur tous les 8 pixels), lu avec interpolation. */
function coarse(seed: number, w: number, h: number, scale: number): (x: number, y: number) => number {
  const gw = Math.ceil(w / CELL) + 2;
  const gh = Math.ceil(h / CELL) + 2;
  const g = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) g[y * gw + x] = fbm2(seed, (x * CELL) / scale, (y * CELL) / scale, 3);
  return (x, y) => {
    const fx = x / CELL;
    const fy = y / CELL;
    const x0 = fx | 0;
    const y0 = fy | 0;
    const tx = fx - x0;
    const ty = fy - y0;
    const i = y0 * gw + x0;
    const a = g[i]!;
    const b = g[i + 1]!;
    const c = g[i + gw]!;
    const d = g[i + gw + 1]!;
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

const mix = (a: RGB, b: RGB, t: number, out: number[]): void => {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
};

/** Grain fin, différent à chaque pixel. */
const grain = (x: number, y: number): number => {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h >>> 0) % 1000) / 1000 - 0.5;
};

interface ColumnCtx {
  t: Terrain;
  look: Look;
  px: Uint8ClampedArray;
  marble: (x: number, y: number) => number;
  seed: number;
}

function paintColumn(c: ColumnCtx, x: number, below: Uint16Array): void {
  const { t, look, px } = c;
  const s = look.soil;
  const tp = look.top;
  const strataShift = noise2(c.seed + 5, x / 90, 0.5) * 50;
  const topDepth = tp.depth + Math.round(noise2(c.seed + 6, x / 14, 0.5) * 5);
  const col = [0, 0, 0];
  let run = 0;
  for (let y = 0; y < t.h; y++) {
    const i = y * t.w + x;
    if (!t.data[i]) {
      run = 0;
      continue;
    }
    run++;
    const m = c.marble(x, y);
    mix(s.a, s.b, Math.min(1, Math.max(0, (m - 0.3) * 2.2)), col);
    const band = Math.sin((y + strataShift + m * 30) / 6.5);
    if (band > 0.72) mix(col as RGB, s.strata, 0.45, col);
    else if (band < -0.85) mix(col as RGB, s.dark, 0.2, col);
    if (run <= topDepth) {
      const k = run / topDepth;
      if (run <= 2) mix(tp.light, tp.color, run / 2, col);
      else mix(tp.color, tp.dark, k * k, col);
    } else if (run <= topDepth + 3) mix(col as RGB, s.dark, 0.45, col);
    let shade = 1 - Math.min(0.3, run / 900) + grain(x, y) * 0.12;
    const under = below[i]!;
    if (under <= 4) shade *= 0.62 + under * 0.07;
    if (!t.data[i - 1] || !t.data[i + 1]) shade *= 0.8;
    const o = i * 4;
    px[o] = col[0]! * shade;
    px[o + 1] = col[1]! * shade;
    px[o + 2] = col[2]! * shade;
    px[o + 3] = 255;
  }
}

/** Distance au vide en dessous (pour assombrir le dessous des surplombs), plafonnée à 60 000. */
function distanceBelow(t: Terrain): Uint16Array {
  const out = new Uint16Array(t.w * t.h);
  for (let x = 0; x < t.w; x++) {
    let run = 0;
    for (let y = t.h - 1; y >= 0; y--) {
      const i = y * t.w + x;
      run = t.data[i] ? Math.min(60000, run + 1) : 0;
      out[i] = run;
    }
  }
  return out;
}

export function paintSoil(t: Terrain, look: Look, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = t.w;
  canvas.height = t.h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(t.w, t.h);
  const below = distanceBelow(t);
  const c: ColumnCtx = { t, look, px: img.data, marble: coarse(seed + 3, t.w, t.h, 70), seed };
  for (let x = 0; x < t.w; x++) paintColumn(c, x, below);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
