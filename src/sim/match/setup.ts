/* Mise en place d'un niveau : terrain, personnages répartis sur la carte, barils et mines, objets de
   décor (leur incrustation dans le sol est faite par le rendu, qui a les images). */
import { Rng } from '../core/rng';
import { MAP_SIZES, WATER_DEPTH, autoMapSize, generateTerrain } from '../terrain/generate';
import { pickSpread, surfaceSpots, type Spot } from '../terrain/spots';
import { themeById, type DecorKind } from '../terrain/themes';
import { newCharacter } from '../world/character';
import { unstick } from '../world/physics';
import { CHAR_R } from '../world/types';
import { World } from '../world/world';
import type { MatchConfig } from './config';

/** une unité de la banque, en pixels du terrain (un personnage de la banque mesure ~21 unités) */
export const BANK_UNIT = 1.45;

export interface Decor {
  id: string;
  variant: number;
  /** milieu de la base de l'objet */
  x: number;
  y: number;
  /** largeur en pixels */
  w: number;
  flip: boolean;
  solid: boolean;
}

export interface Level {
  world: World;
  decor: Decor[];
}

function pickKind(rng: Rng, kinds: DecorKind[]): DecorKind {
  const total = kinds.reduce((s, k) => s + k.f, 0);
  let x = rng.next() * total;
  for (const k of kinds) if ((x -= k.f) < 0) return k;
  return kinds[0]!;
}

function placeDecor(rng: Rng, spots: Spot[], taken: Spot[], theme: MatchConfig['theme'], w: number): Decor[] {
  const kinds = themeById(theme).decor;
  const n = Math.round(w / 85);
  const chosen = pickSpread(spots, n, rng, 55, taken);
  return chosen.map((s) => {
    const k = pickKind(rng, kinds);
    const scale = rng.range(0.85, 1.3) * (k.w > 30 ? 1.25 : 1);
    return {
      id: k.id,
      variant: rng.int(0, 7),
      x: s.x,
      y: s.y + 3,
      w: Math.round(k.w * BANK_UNIT * scale),
      flip: rng.chance(0.5),
      solid: k.solid,
    };
  });
}

export function buildLevel(cfg: MatchConfig): Level {
  const total = cfg.teams.reduce((s, t) => s + t.members.length, 0);
  const size = cfg.rules.size === 'auto' ? autoMapSize(total) : MAP_SIZES[cfg.rules.size];
  const terrain = generateTerrain({ seed: cfg.seed, layout: cfg.layout, size });
  const seaY = size.h - WATER_DEPTH;
  const world = new World(terrain, seaY, cfg.seed);
  const rng = new Rng(cfg.seed ^ 0xabcdef);
  const spots = surfaceSpots(terrain, seaY);
  const spawns = pickSpread(spots, total, rng, Math.min(220, size.w / (total + 1)));
  // l'ordre des places est mélangé : les équipes ne sont pas regroupées
  rng.shuffle(spawns);
  let k = 0;
  // un même pote peut revenir plusieurs fois : LOLO, LOLO 2, LOLO 3…
  const seen = new Map<string, number>();
  cfg.teams.forEach((team, ti) => {
    for (const charId of team.members) {
      const n = (seen.get(charId) ?? 0) + 1;
      seen.set(charId, n);
      const name = n > 1 ? `${charId.toUpperCase()} ${n}` : charId.toUpperCase();
      const ch = newCharacter(world.id(), ti, charId, name, cfg.rules.hp);
      const s = spawns[k++] ?? { x: 100 + k * 60, y: 50 };
      ch.x = s.x;
      ch.y = s.y - CHAR_R - 1;
      ch.facing = s.x < size.w / 2 ? 1 : -1;
      unstick(ch, terrain, CHAR_R);
      world.chars.push(ch);
    }
  });
  const objCount = [0, Math.round(size.w / 380), Math.round(size.w / 190)][cfg.rules.objects]!;
  const objSpots = pickSpread(spots, objCount, rng, 60, spawns);
  objSpots.forEach((s, i) => {
    const kind = i % 3 === 2 ? 'mine' : 'baril';
    const o = world.addObject(kind, s.x, s.y - 8);
    o.resting = false;
  });
  const decor = placeDecor(rng, spots, [...spawns, ...objSpots], cfg.theme, size.w);
  return { world, decor };
}
