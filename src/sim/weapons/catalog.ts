/* Le catalogue des armes et outils. Les images viennent de la banque (objets de décor, animaux, poses) ;
   les réglages de jeu sont ici. */

export type WeaponCat = 'tir' | 'lancer' | 'aerien' | 'corps' | 'pose' | 'outil';

export interface WeaponDef {
  id: string;
  name: string;
  /** image : objet de décor (`prop`), animal (`npc`), pose du personnage (`pose`) ou dessinée (`draw`) */
  icon: { kind: 'prop' | 'npc' | 'pose' | 'draw'; id: string };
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

const W = (
  id: string,
  name: string,
  icon: WeaponDef['icon'],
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

const prop = (id: string) => ({ kind: 'prop' as const, id });
const npc = (id: string) => ({ kind: 'npc' as const, id });
const pose = (id: string) => ({ kind: 'pose' as const, id });
const draw = (id: string) => ({ kind: 'draw' as const, id });

export const WEAPONS: WeaponDef[] = [
  W(
    'pile',
    'Pile-roquette',
    prop('arme-pile'),
    'tir',
    { charge: true },
    'Explose au contact. Le vent la dévie.',
  ),
  W(
    'pigeon',
    'Pigeon voyageur',
    npc('pigeon'),
    'tir',
    { ammo: 1, target: true, crate: 3, charge: true },
    'Touche la cible : il y va tout seul.',
  ),
  W(
    'donuts',
    'Lance-donuts',
    prop('arme-donuts'),
    'tir',
    { shots: 2 },
    'Deux tirs en ligne droite, sans vent.',
  ),
  W(
    'frisbee',
    'Frisbee',
    prop('arme-frisbee'),
    'tir',
    { ammo: 2, charge: true, crate: 3 },
    'Rebondit sur les parois et percute les potes.',
  ),
  W(
    'bidon',
    'Bidon',
    prop('bidon'),
    'lancer',
    { charge: true, fuse: true },
    'Rebondit puis explose à la fin de la minuterie.',
  ),
  W(
    'cd',
    'Boîtier CD',
    prop('arme-boitier-cd'),
    'lancer',
    { ammo: 3, charge: true, fuse: true, crate: 4 },
    'Explose en cinq minidiscs.',
  ),
  W(
    'or',
    'Tonneau en or',
    prop('tonneau-or'),
    'lancer',
    { ammo: 1, delay: 4, charge: true, crate: 1 },
    'Énorme explosion une fois posé.',
  ),
  W(
    'goelands',
    'Raid de goélands',
    npc('goeland'),
    'aerien',
    { ammo: 1, delay: 2, aim: false, target: true, crate: 3 },
    'Une volée de goélands lâche ses bombes sur la cible.',
  ),
  W(
    'vache',
    'Vache céleste',
    prop('vache'),
    'aerien',
    { ammo: 1, delay: 5, aim: false, target: true, crate: 1 },
    'Tombe du ciel et creuse tout sur son passage.',
  ),
  W(
    'castor',
    'Castor fou',
    npc('castor'),
    'pose',
    { ammo: 2, aim: false, crate: 3 },
    'Fonce devant lui ; tire à nouveau pour le faire sauter.',
  ),
  W(
    'baril',
    'Baril',
    prop('baril'),
    'pose',
    { ammo: 1, aim: false, crate: 3 },
    'Posé à tes pieds, explose au bout de 5 s.',
  ),
  W(
    'mine',
    'Caisson-mine',
    prop('caisson'),
    'pose',
    { ammo: 2, aim: false, crate: 3 },
    'S’arme puis saute au passage d’un pote.',
  ),
  W('uppercut', 'Uppercut', pose('uppercut'), 'corps', { aim: false }, 'Envoie en l’air le pote d’à côté.'),
  W(
    'dauphin',
    'Coup de dauphin',
    prop('arme-flipper'),
    'corps',
    { ammo: 2, crate: 2 },
    'Frappe dans la direction visée : vol plané garanti.',
  ),
  W(
    'grappin',
    'Grappin',
    draw('grappin'),
    'outil',
    { ends: false },
    'Accroche-toi et balance-toi (sauter pour lâcher).',
  ),
  W(
    'reacteur',
    'Réacteur',
    prop('van-reacteur'),
    'outil',
    { ammo: 1, aim: false, ends: false, crate: 2 },
    'Vole quelques secondes : haut, gauche, droite.',
  ),
  W(
    'planche',
    'Planche',
    prop('tuile-bois'),
    'outil',
    { ammo: 2, aim: false, target: true, crate: 2 },
    'Pose une poutre près de toi (haut/bas : la tourner).',
  ),
  W(
    'teleport',
    'Téléporteur',
    prop('teleporteur'),
    'outil',
    { ammo: 2, aim: false, target: true, crate: 2 },
    'Touche un endroit libre pour y apparaître.',
  ),
];

export const weaponById = (id: string): WeaponDef | undefined => WEAPONS.find((w) => w.id === id);

export const CATEGORIES: { id: WeaponCat; name: string }[] = [
  { id: 'tir', name: 'Tirs' },
  { id: 'lancer', name: 'Lancers' },
  { id: 'aerien', name: 'Du ciel' },
  { id: 'pose', name: 'À poser' },
  { id: 'corps', name: 'Corps à corps' },
  { id: 'outil', name: 'Outils' },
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
