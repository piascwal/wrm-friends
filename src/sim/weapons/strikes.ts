/* Ce qui tombe du ciel : raid de bernaches, vache, pluie de caissons, barbecue volant, météores. */
import type { Character } from '../world/types';
import type { World } from '../world/world';

const SKY_Y = -140;

/** Images de chute depuis SKY_Y jusqu'à la hauteur `y` (vitesse de départ 1). */
const fallFrames = (y: number, g = 0.22) => (-1 + Math.sqrt(1 + 2 * g * Math.max(0, y - SKY_Y))) / g;

/** Raid : cinq bombes lâchées en ligne, en amont, pour tomber sur la cible. */
export function raid(w: World, ch: Character, x: number, y: number): void {
  const dir = ch.facing;
  w.emit({ e: 'raid', x, dir });
  const fall = fallFrames(y);
  for (let i = 0; i < 5; i++) {
    w.addProjectile({
      kind: 'oeuf',
      x: x + (i - 2) * 26 - dir * 2.6 * fall,
      y: SKY_Y - i * 6,
      vx: dir * 2.6,
      vy: 1,
      r: 3,
      owner: ch.id,
      age: 20,
    });
  }
}

export function cow(w: World, ch: Character, x: number): void {
  w.addProjectile({ kind: 'vache', x, y: -220, vy: 2, r: 12, owner: ch.id });
}

/** Cinq caissons-mines lâchés en éventail au-dessus de la cible. */
export function mineRain(w: World, x: number): void {
  w.emit({ e: 'raid', x, dir: 1 });
  for (let i = 0; i < 5; i++)
    w.addObject('mine', x + (i - 2) * 30 + w.rng.range(-6, 6), SKY_Y - i * 20, { timer: 60, vy: 1 });
}

/** Barbecue volant : des braises tombent en pluie sur la zone. */
export function embers(w: World, ch: Character, x: number): void {
  w.emit({ e: 'raid', x, dir: ch.facing });
  for (let i = 0; i < 18; i++) {
    w.addProjectile({
      kind: 'flamme',
      x: x + w.rng.range(-55, 55),
      y: SKY_Y - w.rng.range(0, 90),
      vx: w.rng.range(-0.4, 0.4),
      vy: 1,
      r: 2,
      fuse: 420 + w.rng.int(0, 120),
      owner: ch.id,
    });
  }
}

/** Pluie de météores : seize roches sur toute la carte, les unes après les autres. */
export function meteors(w: World, ch: Character): void {
  w.emit({ e: 'say', text: 'Pluie de météores !' });
  for (let i = 0; i < 16; i++) {
    w.addProjectile({
      kind: 'meteore',
      x: w.rng.range(40, w.terrain.w - 40),
      y: SKY_Y - 60,
      vx: w.rng.range(-1.5, 1.5),
      vy: 4,
      r: 4,
      fuse: i * 14 + w.rng.int(0, 10),
      owner: ch.id,
    });
  }
}
