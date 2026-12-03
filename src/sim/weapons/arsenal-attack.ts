/* Les armes qui font mal à distance : tirs, lancers, coups venus du ciel. Les bases du genre (fusée,
   grenade, tir droit) côtoient des inventions maison. */
import { W, prop, wanted, type WeaponDef } from './weapon-def';

export const SHOTS: WeaponDef[] = [
  W(
    'pile',
    'Pile-roquette',
    prop('arme-pile'),
    'tir',
    { charge: true },
    'Fusée : explose au contact. Le vent la dévie.',
  ),
  W(
    'donuts',
    'Lance-donuts',
    prop('arme-donuts'),
    'tir',
    { shots: 2 },
    'Deux tirs en ligne droite, sans vent ni gravité.',
  ),
  W(
    'bulle',
    'Bulle de savon',
    wanted('bulle'),
    'tir',
    { ammo: 2, crate: 3 },
    'Enferme le premier pote touché et l’emporte vers le ciel… puis éclate. Bonne chute !',
  ),
  W(
    'lasso',
    'Lasso',
    wanted('lasso'),
    'tir',
    { ammo: 2, crate: 3 },
    'Attrape un pote au loin et le tire vers toi d’un coup sec.',
  ),
  W(
    'boomerang',
    'Boomerang',
    wanted('boomerang'),
    'tir',
    { ammo: 2, charge: true, crate: 3 },
    'Part, revient vers toi, et cogne tous les potes sur son passage, à l’aller comme au retour.',
  ),
  W(
    'fusee',
    'Feu d’artifice',
    wanted('feu-artifice'),
    'tir',
    { ammo: 2, charge: true, crate: 3 },
    'Monte, puis éclate en haut de sa course en une gerbe d’étincelles qui retombent.',
  ),
  W(
    'frisbee',
    'Frisbee',
    prop('arme-frisbee'),
    'tir',
    { ammo: 2, charge: true, crate: 3 },
    'Rebondit sur les murs et percute le premier pote touché.',
  ),
];

export const THROWS: WeaponDef[] = [
  W(
    'bidon',
    'Bidon',
    prop('bidon'),
    'lancer',
    { charge: true, fuse: true },
    'Grenade : rebondit, puis explose à la fin de la minuterie (1 à 5 s).',
  ),
  W(
    'chewing',
    'Chewing-gum',
    wanted('chewing-gum'),
    'lancer',
    { ammo: 2, charge: true, crate: 3 },
    'Colle au premier pote ou au premier mur touché, puis explose 3 s plus tard.',
  ),
  W(
    'petanque',
    'Boule de pétanque',
    wanted('petanque'),
    'lancer',
    { ammo: 2, charge: true, crate: 3 },
    'Lourde, elle roule loin sur les pentes et explose contre le premier pote… ou quand elle s’arrête.',
  ),
  W(
    'disco',
    'Boule disco',
    wanted('boule-disco'),
    'lancer',
    { ammo: 1, delay: 2, charge: true, crate: 2 },
    'Une fois posée, elle tourne et lance des rayons dans tous les sens pendant 4 s.',
  ),
];

export const SKY: WeaponDef[] = [
  W(
    'orage',
    'Nuage d’orage',
    wanted('nuage-orage'),
    'aerien',
    { ammo: 1, delay: 2, aim: false, target: true, crate: 3 },
    'Un nuage se place au-dessus de la cible et foudroie quatre fois le pote le plus proche.',
  ),
  W(
    'montgolfiere',
    'Montgolfière',
    wanted('montgolfiere'),
    'aerien',
    { ammo: 1, delay: 2, aim: false, crate: 2 },
    'Part de chez toi, dérive avec le vent et lâche cinq sacs de sable en chemin.',
  ),
  W(
    'enclume',
    'Enclume',
    wanted('enclume'),
    'aerien',
    { ammo: 1, delay: 3, aim: false, target: true, crate: 2 },
    'Tombe tout droit sur la cible, traverse le sol et assomme le premier pote dessous.',
  ),
];
