/* La fiche d'une arme : image, famille, munitions, façon de viser et de tirer. */

export type WeaponCat = 'tir' | 'lancer' | 'aerien' | 'pose' | 'corps' | 'outil' | 'grand';

export interface WeaponIcon {
  /** objet de décor (`prop`), animal (`npc`), pose du personnage (`pose`) ou dessinée (`draw`) */
  kind: 'prop' | 'npc' | 'pose' | 'draw';
  id: string;
  /** dessin de secours tant que l'image n'est pas dans la banque */
  draw?: string;
}

export interface WeaponDef {
  id: string;
  name: string;
  icon: WeaponIcon;
  cat: WeaponCat;
  /** munitions au départ (-1 : illimité) */
  ammo: number;
  /** nombre de manches avant de pouvoir l'utiliser */
  delay: number;
  /** utilise l'angle de visée */
  aim: boolean;
  /** puissance à charger en maintenant le tir */
  charge: boolean;
  /** minuterie réglable (1 à 5 s) */
  fuse: boolean;
  /** demande de toucher un point de la carte */
  target: boolean;
  /** le tour s'arrête après usage (temps de repli) */
  ends: boolean;
  /** coups par tour */
  shots: number;
  /** probabilité relative dans les caisses (0 : jamais) */
  crate: number;
  desc: string;
}

export const W = (
  id: string,
  name: string,
  icon: WeaponIcon,
  cat: WeaponCat,
  o: Partial<WeaponDef>,
  desc: string,
): WeaponDef => ({
  id,
  name,
  icon,
  cat,
  ammo: -1,
  delay: 0,
  aim: true,
  charge: false,
  fuse: false,
  target: false,
  ends: true,
  shots: 1,
  crate: 0,
  desc,
  ...o,
});

export const prop = (id: string): WeaponIcon => ({ kind: 'prop', id });
export const npc = (id: string): WeaponIcon => ({ kind: 'npc', id });
export const pose = (id: string): WeaponIcon => ({ kind: 'pose', id });
export const draw = (id: string): WeaponIcon => ({ kind: 'draw', id, draw: id });
/** Image demandée à la banque (props `arme-<id>`), dessinée en attendant. */
export const wanted = (id: string): WeaponIcon => ({ kind: 'prop', id: `arme-${id}`, draw: id });
