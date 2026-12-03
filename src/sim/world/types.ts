/* Les entités du monde : personnages, projectiles, objets posés (barils, mines, caisses). Positions en
   pixels du terrain, vitesses en pixels par image (60 images par seconde). */

export const GRAVITY = 0.22;
/** poussée du vent sur un objet lancé de poids moyen, par image, pour un vent de 1 */
export const WIND_PUSH = 0.05;
/** rayon de collision d'un personnage (cercle centré sur le bas du corps) */
export const CHAR_R = 6;
/** hauteur d'un personnage debout, de ses pieds au sommet de sa tête */
export const CHAR_H = 30;

export type Gear = '' | 'skate';

export type CharState = 'stand' | 'air' | 'rope' | 'jet' | 'dead';

export interface Character {
  id: number;
  team: number;
  charId: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** angle de visée : 0 = horizontal devant, négatif = vers le haut */
  aim: number;
  hp: number;
  state: CharState;
  /** encore dans la partie (mort et noyé : false) */
  alive: boolean;
  drowned: boolean;
  /** projeté par un coup : pas de contrôle jusqu'à l'arrêt */
  knocked: boolean;
  walkPhase: number;
  /** images depuis le dernier pas (pose de marche) */
  moved: number;
  /** images depuis le dernier dégât (pose « touché ») */
  hurt: number;
  /** pose d'action temporaire (tir, coup) et sa durée restante */
  act: string;
  actT: number;
  rope: { ax: number; ay: number; len: number } | null;
  fuel: number;
  /** dégâts reçus pendant le tour (affichés en fin de tour) */
  pending: number;
  /** salto arrière : images depuis le départ (0 = aucun) */
  flip: number;
  /** images passées coincé contre le sol sans vraiment bouger (pour le forcer au repos) */
  still: number;
  /** équipement du tour : skate (marche rapide, sauts longs) */
  gear: Gear;
}

export interface Projectile {
  id: number;
  kind: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  /** minuterie en images (-1 : aucune) */
  fuse: number;
  bounces: number;
  owner: number;
  tx: number;
  ty: number;
  /** rotation pour l'affichage */
  angle: number;
  /** au repos sur le sol depuis n images */
  rest: number;
  done: boolean;
}

export type ObjectKind = 'baril' | 'mine' | 'caisse' | 'soin' | 'trampoline';

export interface WorldObject {
  id: number;
  kind: ObjectKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  resting: boolean;
  hp: number;
  /** mine : images avant armement ; puis minuterie une fois déclenchée */
  timer: number;
  triggered: boolean;
  /** caisse d'armes : l'arme qu'elle contient */
  content: string;
  alive: boolean;
  /** en parachute (caisses qui tombent du ciel) */
  chute: boolean;
}

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
