/* Le catalogue des armes et outils. Les images viennent de la banque (objets de décor, animaux, poses) ;
   les réglages de jeu sont ici. */
import { SHOTS, SKY, THROWS } from './arsenal-attack';
import { BIG, MELEE, PLACED, TOOLS } from './arsenal-tools';
import type { WeaponCat, WeaponDef } from './weapon-def';

export type { WeaponCat, WeaponDef } from './weapon-def';

export const WEAPONS: WeaponDef[] = [...SHOTS, ...THROWS, ...SKY, ...PLACED, ...MELEE, ...TOOLS, ...BIG];

export const weaponById = (id: string): WeaponDef | undefined => WEAPONS.find((w) => w.id === id);

export const CATEGORIES: { id: WeaponCat; name: string }[] = [
  { id: 'tir', name: 'Tirs' },
  { id: 'lancer', name: 'Lancers' },
  { id: 'aerien', name: 'Du ciel' },
  { id: 'pose', name: 'À poser' },
  { id: 'corps', name: 'Corps à corps' },
  { id: 'outil', name: 'Outils' },
  { id: 'grand', name: 'Grands moyens' },
];

/** Arme tirée au sort pour une caisse, pondérée. */
export function crateWeapon(r: number): string {
  const pool = WEAPONS.filter((w) => w.crate > 0);
  const total = pool.reduce((s, w) => s + w.crate, 0);
  let x = r * total;
  for (const w of pool) {
    x -= w.crate;
    if (x < 0) return w.id;
  }
  return pool[0]!.id;
}
