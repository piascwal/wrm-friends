/* Les armes à poser, le corps à corps, les outils et les grands moyens. */
import { W, npc, pose, prop, wanted, type WeaponDef } from './weapon-def';

export const PLACED: WeaponDef[] = [
  W(
    'baril',
    'Baril',
    prop('baril'),
    'pose',
    { ammo: 1, aim: false, crate: 3 },
    'Posé à tes pieds, il explose au bout de 5 s. Sauve-toi !',
  ),
  W(
    'mine',
    'Caisson-mine',
    prop('caisson'),
    'pose',
    { ammo: 2, aim: false, crate: 3 },
    'S’arme en 2 s, puis saute au passage d’un pote.',
  ),
  W(
    'voiture',
    'Voiture téléguidée',
    wanted('voiture-telecommandee'),
    'pose',
    { ammo: 1, aim: false, crate: 3 },
    'Tu la pilotes : gauche et droite, haut pour sauter, FEU pour la faire sauter.',
  ),
  W(
    'caribou',
    'Caribou furieux',
    npc('caribou'),
    'pose',
    { ammo: 1, delay: 2, aim: false, crate: 2 },
    'Charge droit devant, saute les obstacles et explose au premier pote touché.',
  ),
  W(
    'aimant',
    'Aimant géant',
    wanted('aimant'),
    'pose',
    { ammo: 1, aim: false, crate: 2 },
    'Posé à tes pieds, il attire les potes alentour pendant 3 s puis explose. Éloigne-toi vite !',
  ),
  W(
    'enceinte',
    'Enceinte',
    prop('enceinte-34'),
    'pose',
    { ammo: 1, aim: false, crate: 2 },
    'Trois coups de basse qui repoussent tous les potes autour d’elle. Pousse-les à l’eau !',
  ),
];

export const MELEE: WeaponDef[] = [
  W(
    'uppercut',
    'Uppercut',
    pose('uppercut'),
    'corps',
    { aim: false },
    'Envoie en l’air le pote juste devant toi.',
  ),
  W(
    'gifle',
    'Gifle tournante',
    pose('punch_light'),
    'corps',
    { ammo: 2, aim: false, crate: 2 },
    'Tu tournes sur toi-même : les potes des deux côtés prennent une gifle.',
  ),
  W(
    'souffleur',
    'Souffleur de feuilles',
    wanted('souffleur'),
    'corps',
    { ammo: 2, crate: 2 },
    'Souffle fort dans la direction visée pendant 2 s : ça ne fait pas mal, mais ça pousse.',
  ),
];

export const TOOLS: WeaponDef[] = [
  W(
    'grappin',
    'Grappin',
    wanted('grappin'),
    'outil',
    { ends: false },
    'Vise et tire : accroche-toi, balance-toi (haut/bas pour la longueur, saut pour lâcher).',
  ),
  W(
    'reacteur',
    'Réacteur',
    prop('van-reacteur'),
    'outil',
    { ammo: 1, aim: false, ends: false, crate: 2 },
    'Vole quelques secondes : haut pour monter, gauche et droite pour aller de côté.',
  ),
  W(
    'skate',
    'Skate',
    wanted('skate'),
    'outil',
    { ammo: 2, aim: false, ends: false, crate: 2 },
    'Pour ce tour, tu roules trois fois plus vite et tes sauts vont bien plus loin.',
  ),
  W(
    'trampoline',
    'Trampoline',
    prop('trampoline-bois'),
    'outil',
    { ammo: 2, aim: false, target: true, ends: false, crate: 2 },
    'Pose un trampoline près de toi : tout pote qui tombe dessus rebondit très haut.',
  ),
  W(
    'aspirateur',
    'Aspirateur à terre',
    wanted('aspirateur'),
    'outil',
    { ammo: 2, crate: 2 },
    'Aspire la terre devant toi (dans la direction visée) et attire les potes qui s’y trouvent.',
  ),
  W(
    'echange',
    'Échangeur',
    wanted('echangeur'),
    'outil',
    { ammo: 1, aim: false, target: true, crate: 2 },
    'Touche un pote, ami ou ennemi : vous échangez vos places.',
  ),
];

export const BIG: WeaponDef[] = [
  W(
    'maree',
    'Conque des marées',
    wanted('conque'),
    'grand',
    { ammo: 1, delay: 5, aim: false, crate: 1 },
    'Souffle dans la conque : la mer monte d’un coup, pour toute la partie.',
  ),
  W(
    'trounoir',
    'Trou noir en bocal',
    wanted('trou-noir'),
    'grand',
    { ammo: 1, delay: 6, aim: false, target: true, crate: 1 },
    'Ouvre un trou noir sur la cible : il avale la terre, aspire les potes, puis explose.',
  ),
];
