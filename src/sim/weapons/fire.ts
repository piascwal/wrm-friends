/* Utiliser une arme : créer le projectile, frapper, poser, se téléporter. Renvoie false si l'usage
   est impossible (cible invalide, personne à frapper n'est pas un échec). */
import { hurt } from '../world/character';
import { bodyCenter, charsInCircle, explode } from '../world/explosion';
import { unstick } from '../world/physics';
import { CHAR_R, type Character } from '../world/types';
import type { World } from '../world/world';
import { aimDir, fireRope, startJet } from './movers';

export interface FireParams {
  /** puissance de 0 à 1 */
  power: number;
  /** minuterie en secondes */
  fuse: number;
  target: { x: number; y: number } | null;
}

export const MAX_SPEED = 13;
export const BEAM_HALF = 34;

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

/** Lance-donuts : tir instantané en ligne droite. */
function hitscan(w: World, ch: Character): void {
  const d = aimDir(ch);
  const b = bodyCenter(ch);
  let x = b.x + d.x * 8;
  let y = b.y + d.y * 8;
  for (let i = 0; i < 900; i++) {
    x += d.x;
    y += d.y;
    const hit = charsInCircle(w, x, y, 0, ch.id)[0];
    if (hit) {
      hurt(hit, 25, w.emit);
      hit.vx += d.x * 3.2;
      hit.vy += d.y * 3.2 - 1.6;
      hit.state = 'air';
      hit.knocked = true;
      break;
    }
    if (w.terrain.solid(x, y)) {
      explode(w, x, y, 13, 18, { knock: 0.6 });
      break;
    }
  }
  w.emit({ e: 'shot', x0: b.x, y0: b.y, x1: x, y1: y });
}

function melee(w: World, ch: Character, kind: 'uppercut' | 'dauphin'): void {
  const b = bodyCenter(ch);
  const d = aimDir(ch);
  const hx = kind === 'dauphin' ? b.x + d.x * 14 : b.x + ch.facing * 14;
  const hy = kind === 'dauphin' ? b.y + d.y * 14 : b.y;
  for (const t of charsInCircle(w, hx, hy, 9, ch.id)) {
    hurt(t, kind === 'dauphin' ? 30 : 28, w.emit);
    if (kind === 'dauphin') {
      t.vx = d.x * 11;
      t.vy = d.y * 11 - 2;
    } else {
      t.vx = ch.facing * 1.6;
      t.vy = -8.5;
    }
    t.state = 'air';
    t.knocked = true;
    t.y -= 2;
  }
  if (kind === 'uppercut') {
    ch.state = 'air';
    ch.vx = ch.facing * 1;
    ch.vy = -6;
    ch.y -= 2;
  }
}

function teleport(w: World, ch: Character, x: number, y: number): boolean {
  if (y > w.seaY - 10 || !w.terrain.circleFree(x, y, CHAR_R + 2) || w.terrain.solid(x, y - 18)) return false;
  w.emit({ e: 'teleport', x0: ch.x, y0: ch.y, x1: x, y1: y });
  ch.x = x;
  ch.y = y;
  ch.vx = ch.vy = 0;
  ch.state = 'air';
  return true;
}

function beam(w: World, ch: Character, x: number, y: number): boolean {
  if (Math.hypot(x - ch.x, y - ch.y) > 170) return false;
  // la planche ne peut pas enfermer quelqu'un
  if (w.living().some((c) => Math.hypot(c.x - x, c.y - 8 - y) < BEAM_HALF * 0.6)) return false;
  w.terrain.fillBeam(x, y, BEAM_HALF, 4, ch.aim * 0.9);
  w.emit({ e: 'beam', x, y, angle: ch.aim * 0.9 });
  for (const c of w.chars) unstick(c, w.terrain, CHAR_R, 12);
  return true;
}

export function fireWeapon(w: World, ch: Character, id: string, p: FireParams): boolean {
  const speed = 1.5 + MAX_SPEED * p.power;
  const fuse = Math.round(p.fuse * 60);
  w.emit({ e: 'fire', weapon: id, x: ch.x, y: ch.y });
  ch.act = id === 'uppercut' ? 'uppercut' : 'punch_heavy';
  ch.actT = 22;
  const t = p.target;
  switch (id) {
    case 'pile':
      launch(w, ch, 'pile', speed);
      return true;
    case 'bidon':
    case 'cd':
      launch(w, ch, id, speed, { fuse, r: 3 });
      return true;
    case 'or':
      launch(w, ch, 'or', speed, { r: 4 });
      return true;
    case 'frisbee':
      launch(w, ch, 'frisbee', 3 + speed * 0.75, { r: 4 });
      return true;
    case 'pigeon':
      if (!t) return false;
      launch(w, ch, 'pigeon', Math.max(4, speed * 0.7), { tx: t.x, ty: t.y, r: 4 });
      return true;
    case 'donuts':
      hitscan(w, ch);
      return true;
    case 'uppercut':
    case 'dauphin':
      melee(w, ch, id);
      return true;
    default:
      return fireSpecial(w, ch, id, p);
  }
}

function fireSpecial(w: World, ch: Character, id: string, p: FireParams): boolean {
  const t = p.target;
  switch (id) {
    case 'baril':
      w.addProjectile({ kind: 'baril', x: ch.x + ch.facing * 6, y: ch.y - 4, fuse: 300, r: 5, owner: ch.id });
      return true;
    case 'mine':
      w.addObject('mine', ch.x + ch.facing * 8, ch.y - 4, { timer: 120 });
      return true;
    case 'castor':
      w.addProjectile({
        kind: 'castor',
        x: ch.x + ch.facing * 8,
        y: ch.y - 2,
        tx: ch.facing,
        r: 5,
        owner: ch.id,
      });
      return true;
    case 'goelands':
      if (!t) return false;
      raid(w, ch, t.x, t.y);
      return true;
    case 'vache':
      if (!t) return false;
      w.addProjectile({ kind: 'vache', x: t.x, y: -220, vy: 2, r: 12, owner: ch.id });
      return true;
    case 'teleport':
      return !!t && teleport(w, ch, t.x, t.y);
    case 'planche':
      return !!t && beam(w, ch, t.x, t.y);
    case 'grappin': {
      const d = aimDir(ch);
      return fireRope(w, ch, d.x, d.y) !== null;
    }
    case 'reacteur':
      startJet(ch);
      return true;
  }
  return false;
}

/** Raid de goélands : cinq bombes lâchées en ligne au-dessus de la cible. */
function raid(w: World, ch: Character, x: number, y: number): void {
  const dir = ch.facing;
  w.emit({ e: 'raid', x, dir });
  // temps de chute jusqu'à la hauteur visée : les bombes partent en amont pour tomber dessus
  const fall = (-1 + Math.sqrt(1 + 2 * 0.22 * Math.max(0, y + 140))) / 0.22;
  for (let i = 0; i < 5; i++) {
    w.addProjectile({
      kind: 'oeuf',
      x: x + (i - 2) * 26 - dir * 2.6 * fall,
      y: -140 - i * 6,
      vx: dir * 2.6,
      vy: 1,
      r: 3,
      owner: ch.id,
      age: 20,
    });
  }
}
