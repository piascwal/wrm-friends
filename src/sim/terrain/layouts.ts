/* Les formes de niveau : chaque forme donne un « champ » (positif = sol) calculé sur une grille
   grossière, puis lissé au pixel. Formes alambiquées : surplombs, grottes, arches, îlots suspendus. */
import { fbm1, fbm2 } from '../core/noise';

export type LayoutId = 'iles' | 'continent' | 'grotte' | 'archipel' | 'falaises';

export const LAYOUTS: { id: LayoutId; name: string }[] = [
  { id: 'iles', name: 'Îles' },
  { id: 'continent', name: 'Continent' },
  { id: 'grotte', name: 'Grotte' },
  { id: 'archipel', name: 'Archipel suspendu' },
  { id: 'falaises', name: 'Falaises' },
];

export interface FieldCtx {
  seed: number;
  w: number;
  h: number;
  /** niveau de l'eau (y) */
  sea: number;
}

const smoothstep = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Bords de la carte : le sol plonge dans l'eau à gauche et à droite. */
const edgeFade = (c: FieldCtx, x: number): number =>
  smoothstep(0, c.w * 0.07, x) * smoothstep(c.w, c.w * 0.93, x);

/** Hauteur du relief principal (y de la surface). */
function surface(c: FieldCtx, x: number, top: number, amp: number): number {
  const big = fbm1(c.seed + 11, x / 520, 3);
  const small = fbm1(c.seed + 12, x / 90, 3);
  return top + (big - 0.5) * amp * 2 + (small - 0.5) * amp * 0.45;
}

/** Trous des grottes : positif là où il faut creuser. */
function caves(c: FieldCtx, x: number, y: number, level: number): number {
  const n = fbm2(c.seed + 21, x / 120, y / 85, 4);
  const n2 = fbm2(c.seed + 22, x / 55, y / 45, 3);
  return Math.max(0, n - level) * 7 + Math.max(0, n2 - 0.74) * 5;
}

/** Masses en surplomb au-dessus du relief. */
function overhangs(c: FieldCtx, x: number, y: number, level: number): number {
  const n = fbm2(c.seed + 31, x / 150, y / 70, 4);
  return Math.max(0, n - level) * 9;
}

function ground(c: FieldCtx, x: number, y: number, s: number): number {
  return Math.max(-1.5, Math.min(1.5, (y - s) / 45));
}

function iles(c: FieldCtx, x: number, y: number): number {
  const s = surface(c, x, c.h * 0.5, c.h * 0.13);
  const gaps = fbm1(c.seed + 41, x / 380, 2);
  const isl = smoothstep(0.32, 0.42, gaps) * edgeFade(c, x);
  const base = ground(c, x, y, s) * isl - (1 - isl) * 1.2;
  return base + overhangs(c, x, y, 0.66) * (y < s ? 1 : 0) * isl - caves(c, x, y, 0.6);
}

function continent(c: FieldCtx, x: number, y: number): number {
  const s = surface(c, x, c.h * 0.42, c.h * 0.16);
  const e = edgeFade(c, x);
  const base = ground(c, x, y, s) * e - (1 - e) * 1.2;
  return base + overhangs(c, x, y, 0.64) * (y < s ? e : 0) - caves(c, x, y, 0.56);
}

function grotte(c: FieldCtx, x: number, y: number): number {
  const floor = surface(c, x, c.h * 0.66, c.h * 0.1);
  const ceil = c.h * 0.16 + (fbm1(c.seed + 51, x / 160, 3) - 0.5) * c.h * 0.22;
  const roof = Math.max(-1.5, Math.min(1.5, (ceil - y) / 40));
  const pillars = Math.max(0, fbm2(c.seed + 52, x / 70, y / 400, 3) - 0.6) * 8;
  const e = edgeFade(c, x);
  const f = Math.max(ground(c, x, y, floor), roof, pillars - 0.3) * e - (1 - e);
  return f + overhangs(c, x, y, 0.62) - caves(c, x, y, 0.62);
}

function archipel(c: FieldCtx, x: number, y: number): number {
  const s = surface(c, x, c.h * 0.78, c.h * 0.05);
  const e = edgeFade(c, x);
  const low = ground(c, x, y, s) * e - (1 - e) * 1.2;
  const band = smoothstep(c.h * 0.12, c.h * 0.3, y) * smoothstep(c.h * 0.8, c.h * 0.55, y);
  const blobs = (fbm2(c.seed + 61, x / 170, y / 95, 4) - 0.55) * 8 * band * e;
  return Math.max(low, blobs) - caves(c, x, y, 0.66);
}

function falaises(c: FieldCtx, x: number, y: number): number {
  const steps = Math.floor(fbm1(c.seed + 71, x / 300, 2) * 6) / 6;
  const s = c.h * 0.25 + steps * c.h * 0.5 + (fbm1(c.seed + 72, x / 60, 3) - 0.5) * 40;
  const e = edgeFade(c, x);
  const base = ground(c, x, y, s) * e - (1 - e) * 1.2;
  return base + overhangs(c, x, y, 0.65) * (y < s ? e : 0) - caves(c, x, y, 0.58);
}

export const FIELDS: Record<LayoutId, (c: FieldCtx, x: number, y: number) => number> = {
  iles,
  continent,
  grotte,
  archipel,
  falaises,
};
