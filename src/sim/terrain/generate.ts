/* Génère le masque d'un niveau : champ grossier (une valeur tous les 4 pixels), nettoyage des
   miettes, contours lissés au pixel, puis tunnels sinueux. */
import { Rng } from '../core/rng';
import { FIELDS, type FieldCtx, type LayoutId } from './layouts';
import { Terrain } from './terrain';

const CELL = 4;

export interface MapSize {
  w: number;
  h: number;
}

export const MAP_SIZES: Record<'S' | 'M' | 'L', MapSize> = {
  S: { w: 1800, h: 900 },
  M: { w: 2300, h: 1080 },
  L: { w: 2800, h: 1250 },
};

/** Carte « auto » : la largeur suit le nombre de potes, pour ne pas passer la partie à se
    rejoindre quand on est peu nombreux. 6 potes : ~1500 px ; 12 : ~1900 ; 24 et plus : 2800. */
export function autoMapSize(characters: number): MapSize {
  const w = Math.round(Math.min(2800, Math.max(1300, 1100 + 70 * characters)) / 10) * 10;
  return { w, h: Math.round((400 + 0.3 * w) / 10) * 10 };
}

/** Hauteur de l'eau au départ (distance au bas de la carte). */
export const WATER_DEPTH = 46;

/** Composantes connexes trop petites : on les efface (les miettes flottantes font sale). */
function removeSpecks(grid: Float32Array, gw: number, gh: number, minCells: number): void {
  const seen = new Uint8Array(gw * gh);
  const stack: number[] = [];
  const comp: number[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (seen[i] || grid[i]! <= 0) continue;
    comp.length = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const k = stack.pop()!;
      comp.push(k);
      const x = k % gw;
      const y = (k / gw) | 0;
      const near = [
        x > 0 ? k - 1 : -1,
        x < gw - 1 ? k + 1 : -1,
        y > 0 ? k - gw : -1,
        y < gh - 1 ? k + gw : -1,
      ];
      for (const n of near) {
        if (n >= 0 && !seen[n] && grid[n]! > 0) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    if (comp.length < minCells) for (const k of comp) grid[k] = -0.5;
  }
}

function field(layout: LayoutId, c: FieldCtx): { grid: Float32Array; gw: number; gh: number } {
  const gw = Math.ceil(c.w / CELL) + 1;
  const gh = Math.ceil(c.h / CELL) + 1;
  const grid = new Float32Array(gw * gh);
  const f = FIELDS[layout];
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) grid[gy * gw + gx] = f(c, gx * CELL, gy * CELL);
  }
  removeSpecks(grid, gw, gh, 70);
  return { grid, gw, gh };
}

/** Seuil au pixel avec interpolation bilinéaire : contours ronds, sans escaliers. */
function rasterize(t: Terrain, grid: Float32Array, gw: number): void {
  for (let y = 0; y < t.h; y++) {
    const gy = y / CELL;
    const y0 = gy | 0;
    const fy = gy - y0;
    for (let x = 0; x < t.w; x++) {
      const gx = x / CELL;
      const x0 = gx | 0;
      const fx = gx - x0;
      const i = y0 * gw + x0;
      const a = grid[i]!;
      const b = grid[i + 1] ?? a;
      const c = grid[i + gw] ?? a;
      const d = grid[i + gw + 1] ?? a;
      const v = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
      if (v > 0) t.data[y * t.w + x] = 1;
    }
  }
}

/** Tunnels sinueux creusés comme par une taupe : des cercles le long d'une marche au hasard. */
function tunnels(t: Terrain, rng: Rng, count: number): void {
  for (let k = 0; k < count; k++) {
    let x = rng.range(t.w * 0.12, t.w * 0.88);
    let y = rng.range(t.h * 0.35, t.h * 0.8);
    if (!t.solid(x, y)) continue;
    let a = rng.range(0, Math.PI * 2);
    const len = rng.int(25, 70);
    for (let i = 0; i < len; i++) {
      const r = 10 + Math.sin(i * 0.3) * 3 + rng.range(0, 5);
      t.carve(x, y, r);
      a += rng.range(-0.45, 0.45);
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 4;
      if (y > t.h - WATER_DEPTH - 30) a = -Math.abs(a);
    }
  }
}

export interface GenParams {
  seed: number;
  layout: LayoutId;
  size: MapSize;
}

export function generateTerrain(p: GenParams): Terrain {
  const t = new Terrain(p.size.w, p.size.h);
  const c: FieldCtx = { seed: p.seed, w: p.size.w, h: p.size.h, sea: p.size.h - WATER_DEPTH };
  const { grid, gw } = field(p.layout, c);
  rasterize(t, grid, gw);
  const rng = new Rng(p.seed ^ 0x5a5a);
  tunnels(t, rng, p.layout === 'grotte' ? 3 : 5);
  return t;
}
