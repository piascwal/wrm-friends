/* Mouvement d'un corps rond dans le terrain : sous-pas pour ne jamais traverser, rebond selon la
   normale de la surface, frottement, et repos quand il ne bouge plus. */
import type { Terrain } from '../terrain/terrain';
import type { Body } from './types';

export interface StepOpts {
  r: number;
  gravity: number;
  /** rebond (0 = colle, 1 = parfait) */
  bounce: number;
  /** frottement tangentiel au contact */
  friction: number;
  /** poussée du vent (pixels par image²) */
  wind?: number;
  /** vitesse maximale (chute en parachute) */
  maxFall?: number;
}

export interface Contact {
  hit: boolean;
  nx: number;
  ny: number;
  /** vitesse au moment du choc */
  speed: number;
}

const NO_CONTACT: Contact = { hit: false, nx: 0, ny: -1, speed: 0 };

/** Bloqué contre un coin dont la normale est mal estimée (elle ne s'oppose pas au mouvement) : on avance
    sur l'axe resté libre, sinon on s'arrête. Sans ça, le corps restait suspendu en l'air. */
function slideOnCorner(b: Body, t: Terrain, r: number, nx: number, ny: number): void {
  if (t.circleFree(b.x, ny, r)) {
    b.y = ny;
    b.vx = 0;
  } else if (t.circleFree(nx, b.y, r)) {
    b.x = nx;
    b.vy = 0;
  } else b.vx = b.vy = 0;
}

/** Fait avancer le corps d'une image ; renvoie le dernier contact avec le sol. */
export function stepBody(b: Body, t: Terrain, o: StepOpts): Contact {
  b.vy += o.gravity;
  if (o.wind) b.vx += o.wind;
  if (o.maxFall !== undefined && b.vy > o.maxFall) b.vy = o.maxFall;
  const speed = Math.hypot(b.vx, b.vy);
  const n = Math.max(1, Math.ceil(speed / 1.5));
  let contact = NO_CONTACT;
  for (let i = 0; i < n; i++) {
    const nx = b.x + b.vx / n;
    const ny = b.y + b.vy / n;
    if (t.circleFree(nx, ny, o.r)) {
      b.x = nx;
      b.y = ny;
      continue;
    }
    const norm = t.normal(nx, ny, o.r + 2) ?? { x: 0, y: -1 };
    const vn = b.vx * norm.x + b.vy * norm.y;
    contact = { hit: true, nx: norm.x, ny: norm.y, speed: Math.hypot(b.vx, b.vy) };
    if (vn < 0) {
      // composante normale renvoyée, composante tangentielle freinée
      const tx = b.vx - vn * norm.x;
      const ty = b.vy - vn * norm.y;
      b.vx = tx * (1 - o.friction) - vn * norm.x * o.bounce;
      b.vy = ty * (1 - o.friction) - vn * norm.y * o.bounce;
    } else slideOnCorner(b, t, o.r, nx, ny);
    // coincé dans le sol (terrain ajouté, téléportation) : on le sort par la normale
    if (!t.circleFree(b.x, b.y, o.r)) {
      b.x += norm.x;
      b.y += norm.y;
    }
    break;
  }
  return contact;
}

/** Poussée du vent sur un corps : seulement s'il est en l'air (un objet posé ne glisse pas). */
export function airWind(b: Body, t: Terrain, r: number, push: number): number {
  return t.circleFree(b.x, b.y + 1.5, r) ? push : 0;
}

/** Un corps posé : y a-t-il du sol juste sous lui ? */
export function supported(b: Body, t: Terrain, r: number): boolean {
  // deux hauteurs : un pixel isolé au bord du cercle peut porter le corps à 0,5 px et pas à 1,5 px
  return !t.circleFree(b.x, b.y + 0.5, r) || !t.circleFree(b.x, b.y + 1.5, r);
}

/** Sort un corps du sol en le remontant (après ajout de terrain ou au départ). */
export function unstick(b: Body, t: Terrain, r: number, maxUp = 60): void {
  for (let i = 0; i < maxUp && !t.circleFree(b.x, b.y, r); i++) b.y -= 1;
}
