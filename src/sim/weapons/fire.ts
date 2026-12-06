/* Utiliser une arme : créer le projectile, ou passer la main au module de l'arme. Renvoie false si
   l'usage est impossible (cible invalide ; personne à frapper n'est pas un échec). */
import { bodyCenter } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';
import { donut, lasso } from './guns';
import { melee } from './melee';
import { aimDir, fireRope, startJet } from './movers';
import { startStorm } from './sky';
import { placeTrampoline } from './tools';
import { startTorch, teleport } from './travel';

export interface FireParams {
  /** puissance de 0 à 1 */
  power: number;
  /** minuterie en secondes */
  fuse: number;
  target: { x: number; y: number } | null;
}

export const MAX_SPEED = 13;

function launch(w: World, ch: Character, kind: string, speed: number, extra: object = {}): void {
  const d = aimDir(ch);
  const b = bodyCenter(ch);
  w.addProjectile({
    kind,
    x: b.x + d.x * 10,
    y: b.y + d.y * 10,
    vx: d.x * speed + ch.vx * 0.5,
    vy: d.y * speed + ch.vy * 0.5,
    owner: ch.id,
    r: 3,
    ...extra,
  });
}

/** Ce qui se pose aux pieds du pote. */
function drop(w: World, ch: Character, kind: string, extra: object = {}): void {
  w.addProjectile({
    kind,
    x: ch.x + ch.facing * 8,
    y: ch.y - 4,
    tx: ch.facing,
    r: 5,
    owner: ch.id,
    ...extra,
  });
}

export function fireWeapon(w: World, ch: Character, id: string, p: FireParams): boolean {
  const speed = 1.5 + MAX_SPEED * p.power;
  w.emit({ e: 'fire', weapon: id, x: ch.x, y: ch.y });
  ch.act = id === 'uppercut' ? 'uppercut' : id === 'gifle' ? 'punch_light' : 'punch_heavy';
  ch.actT = 22;
  const d = aimDir(ch);
  switch (id) {
    case 'pile':
    case 'fusee':
    case 'petanque':
    case 'disco':
    case 'chewing':
      launch(w, ch, id, speed, { r: id === 'petanque' || id === 'disco' ? 4 : 3 });
      return true;
    case 'bidon':
      launch(w, ch, id, speed, { fuse: Math.round(p.fuse * 60) });
      return true;
    case 'frisbee':
      launch(w, ch, 'frisbee', 3 + speed * 0.75, { r: 4 });
      return true;
    case 'boomerang':
      launch(w, ch, 'boomerang', 2 + speed * 0.8, { r: 4, tx: d.x, ty: d.y });
      return true;
    case 'bulle':
      launch(w, ch, 'bulle', 2.4, { r: 6 });
      return true;
    case 'supporters':
      launch(w, ch, id, speed * 0.85, { r: 4, fuse: 60 * 4 });
      return true;
    case 'drone':
      launch(w, ch, 'drone', 2.7, { r: 5, angle: Math.atan2(d.y, d.x) });
      return true;
    case 'donuts':
      donut(w, ch);
      return true;
    case 'lasso':
      lasso(w, ch);
      return true;
    case 'uppercut':
    case 'gifle':
      melee(w, ch, id);
      return true;
    default:
      return placeOrCall(w, ch, id, p.target);
  }
}

function placeOrCall(w: World, ch: Character, id: string, t: FireParams['target']): boolean {
  switch (id) {
    case 'baril':
      drop(w, ch, 'baril', { fuse: 300, y: ch.y - 4 });
      return true;
    case 'mine':
      w.addObject('mine', ch.x + ch.facing * 8, ch.y - 4, { timer: 120 });
      return true;
    case 'voiture':
    case 'caribou':
    case 'aimant':
    case 'enceinte':
      drop(w, ch, id);
      return true;
    case 'orage':
      if (!t) return false;
      startStorm(w, ch, t.x, t.y);
      return true;
    case 'enclume':
      if (!t) return false;
      w.addProjectile({ kind: 'enclume', x: t.x, y: -160, vy: 3, r: 7, owner: ch.id });
      return true;
    case 'montgolfiere':
      w.addProjectile({ kind: 'montgolfiere', x: ch.x, y: 40, tx: ch.facing, owner: ch.id, r: 0 });
      return true;
    case 'trounoir':
      if (!t) return false;
      w.addProjectile({ kind: 'trounoir', x: t.x, y: t.y, owner: ch.id, r: 0 });
      return true;
    default:
      return useTool(w, ch, id, t);
  }
}

function useTool(w: World, ch: Character, id: string, t: FireParams['target']): boolean {
  switch (id) {
    case 'grappin': {
      const d = aimDir(ch);
      return fireRope(w, ch, d.x, d.y) !== null;
    }
    case 'reacteur':
      startJet(ch);
      return true;
    case 'skate':
      ch.gear = 'skate';
      w.emit({ e: 'sound', name: 'gear' });
      return true;
    case 'trampoline':
      return !!t && placeTrampoline(w, ch, t.x, t.y);
    case 'teleporteur':
      return !!t && teleport(w, ch, t.x, t.y);
    case 'chalumeau':
      startTorch(w, ch);
      return true;
  }
  return false;
}
