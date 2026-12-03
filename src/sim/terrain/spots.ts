/* Les endroits où l'on peut poser quelqu'un ou quelque chose : surface praticable, assez de place
   au-dessus, pente raisonnable, au-dessus de l'eau. */
import type { Rng } from '../core/rng';
import type { Terrain } from './terrain';

export interface Spot {
  x: number;
  /** premier pixel de sol */
  y: number;
}

function flatEnough(t: Terrain, x: number, y: number): boolean {
  let ok = 0;
  for (const dx of [-5, 5]) {
    for (let dy = -6; dy <= 6; dy++) {
      if (t.solid(x + dx, y + dy) && !t.solid(x + dx, y + dy - 1)) {
        ok++;
        break;
      }
    }
  }
  return ok === 2;
}

function roomAbove(t: Terrain, x: number, y: number, headroom: number): boolean {
  for (let dy = 1; dy <= headroom; dy++) {
    if (t.solid(x, y - dy) || t.solid(x - 4, y - dy - 2) || t.solid(x + 4, y - dy - 2)) return false;
  }
  return true;
}

/** Toutes les surfaces praticables, une colonne tous les `step` pixels. */
export function surfaceSpots(t: Terrain, seaY: number, headroom = 34, step = 4): Spot[] {
  const out: Spot[] = [];
  for (let x = 30; x < t.w - 30; x += step) {
    for (let y = 8; y < seaY - 6; y++) {
      if (!t.solid(x, y) || t.solid(x, y - 1)) continue;
      if (roomAbove(t, x, y, headroom) && flatEnough(t, x, y)) out.push({ x, y });
    }
  }
  return out;
}

/** Tire `n` emplacements éloignés les uns des autres (et des emplacements déjà pris). */
export function pickSpread(spots: Spot[], n: number, rng: Rng, minDist: number, taken: Spot[] = []): Spot[] {
  const out: Spot[] = [];
  const pool = rng.shuffle(spots.slice());
  let d = minDist;
  while (out.length < n && d > 8) {
    for (const s of pool) {
      if (out.length >= n) break;
      const all = [...taken, ...out];
      if (all.every((o) => Math.hypot(o.x - s.x, o.y - s.y) >= d)) out.push(s);
    }
    d *= 0.7;
  }
  return out;
}
