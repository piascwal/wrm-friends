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
    'castor',
    'Castor fou',
    npc('castor'),
    'pose',
    { ammo: 2, aim: false, crate: 3 },
    'Fonce droit devant ; appuie à nouveau sur FEU pour le faire sauter.',
  ),
  W(
    'moutons',
    'Troupeau de moutons',
    npc('mouton'),
    'pose',
    { ammo: 1, delay: 3, aim: false, crate: 2 },
    'Trois moutons partent devant toi et explosent l’un après l’autre.',
  ),
  W(
    'caribou',
    'Caribou furieux',
    npc('caribou'),
    'pose',
    { ammo: 1, delay: 2, aim: false, crate: 2 },
    'Charge droit devant, saute les obstacles et explose au premier pote touché.',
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
    'dauphin',
    'Coup de palme',
    prop('arme-flipper'),
    'corps',
    { ammo: 2, crate: 2 },
    'Frappe dans la direction visée : vol plané garanti.',
  ),
  W(
    'poele',
    'Coup de poêle',
    wanted('poele'),
    'corps',
    { ammo: 1, delay: 3, aim: false, crate: 2 },
    'Enlève la moitié de sa vie au pote juste devant toi.',
  ),
  W(
    'pichenette',
    'Pichenette',
    pose('punch_light'),
    'corps',
    { aim: false },
    'Une petite poussette, sans dégâts. Redoutable au bord de l’eau.',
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
    'parapluie',
    'Parapluie',
    wanted('parapluie'),
    'outil',
    { ammo: 2, aim: false, ends: false, crate: 2 },
    'S’ouvre pour descendre en douceur : aucun dégât de chute.',
  ),
  W(
    'helium',
    'Ballon d’hélium',
    wanted('ballon-helium'),
    'outil',
    { ammo: 1, aim: false, ends: false, crate: 2 },
    'Pour ce tour, tu sautes très haut et tu retombes lentement.',
  ),
  W(
    'marteau',
    'Marteau-piqueur',
    wanted('marteau-piqueur'),
    'outil',
    { ammo: 2, aim: false, crate: 2 },
    'Creuse droit sous tes pieds pendant 3 s.',
  ),
  W(
    'chalumeau',
    'Chalumeau',
    wanted('chalumeau'),
    'outil',
    { ammo: 2, aim: false, crate: 2 },
    'Perce un tunnel devant toi pendant 3 s et brûle qui s’y trouve.',
  ),
  W(
    'planche',
    'Planche',
    prop('tuile-bois'),
    'outil',
    { ammo: 2, aim: false, target: true, crate: 2 },
    'Pose une poutre près de toi (haut et bas pour la tourner).',
  ),
  W(
    'teleport',
    'Téléporteur',
    prop('teleporteur'),
    'outil',
    { ammo: 2, aim: false, target: true, crate: 2 },
    'Touche un endroit libre de la carte pour y apparaître.',
  ),
];

export const BIG: WeaponDef[] = [
  W(
    'plongeon',
    'Super-plongeon',
    wanted('cape'),
    'grand',
    { ammo: 1, delay: 4, crate: 1 },
    'Tu fonces dans la direction visée et tu exploses à l’arrivée. Tu n’en reviens pas !',
  ),
  W(
    'basses',
    'Caisson de basses',
    prop('enceinte-34'),
    'grand',
    { ammo: 1, delay: 4, aim: false, crate: 1 },
    'Tremblement de terre : tout le monde est secoué, attention à l’eau.',
  ),
  W(
    'meteores',
    'Pluie de météores',
    wanted('meteore'),
    'grand',
    { ammo: 1, delay: 7, aim: false, crate: 1 },
    'Des météores s’abattent partout sur la carte pendant quelques secondes.',
  ),
];
