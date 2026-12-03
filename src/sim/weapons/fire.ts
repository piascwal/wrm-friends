/* Utiliser une arme : créer le projectile, ou passer la main au module de l'arme. Renvoie false si
   l'usage est impossible (cible invalide ; personne à frapper n'est pas un échec). */
import { bodyCenter } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';
import { corks, donut } from './guns';
import { melee } from './melee';
import { aimDir, fireRope, startJet } from './movers';
import { cow, embers, meteors, mineRain, raid } from './strikes';
import { beam, dive, quake, startTool, teleport } from './tools';

export { BEAM_HALF } from './tools';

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

export function fireWeapon(w: World, ch: Character, id: string, p: FireParams): boolean {
  const speed = 1.5 + MAX_SPEED * p.power;
  const fuse = Math.round(p.fuse * 60);
  w.emit({ e: 'fire', weapon: id, x: ch.x, y: ch.y });
  ch.act = id === 'uppercut' ? 'uppercut' : id === 'pichenette' ? 'punch_light' : 'punch_heavy';
  ch.actT = 22;
  const t = p.target;
  switch (id) {
    case 'pile':
      launch(w, ch, 'pile', speed);
      return true;
    case 'bidon':
    case 'cd':
    case 'ananas':
      launch(w, ch, id, speed, { fuse, r: id === 'ananas' ? 4 : 3 });
      return true;
    case 'sauce':
    case 'taupe':
      launch(w, ch, id, speed, { r: 3 });
      return true;
    case 'arc':
      launch(w, ch, 'fleche', 11, { r: 2 });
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
      donut(w, ch);
      return true;
    case 'bouchons':
      corks(w, ch);
      return true;
    case 'uppercut':
    case 'dauphin':
    case 'poele':
    case 'pichenette':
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
    case 'caribou':
      w.addProjectile({ kind: id, x: ch.x + ch.facing * 8, y: ch.y - 2, tx: ch.facing, r: 5, owner: ch.id });
      return true;
    case 'moutons':
      for (let i = 0; i < 3; i++) {
        const x = ch.x + ch.facing * (8 + i * 4);
        w.addProjectile({
          kind: 'mouton',
          x,
          y: ch.y - 2,
          tx: ch.facing,
          r: 5,
          owner: ch.id,
          fuse: 170 + i * 50,
        });
      }
      return true;
    case 'goeland': {
      const b = bodyCenter(ch);
      const angle = ch.facing > 0 ? -0.9 : Math.PI + 0.9;
      w.addProjectile({ kind: 'goeland', x: b.x + ch.facing * 8, y: b.y - 6, angle, r: 4, owner: ch.id });
      return true;
    }
    default:
      return fireFromSky(w, ch, id, t) || fireTool(w, ch, id, t);
  }
}

function fireFromSky(w: World, ch: Character, id: string, t: FireParams['target']): boolean {
  switch (id) {
    case 'goelands':
      if (!t) return false;
      raid(w, ch, t.x, t.y);
      return true;
    case 'vache':
      if (!t) return false;
      cow(w, ch, t.x);
      return true;
    case 'caissons':
      if (!t) return false;
      mineRain(w, t.x);
      return true;
    case 'barbecue':
      if (!t) return false;
      embers(w, ch, t.x);
      return true;
    case 'meteores':
      meteors(w, ch);
      return true;
  }
  return false;
}

function fireTool(w: World, ch: Character, id: string, t: FireParams['target']): boolean {
  switch (id) {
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
    case 'parapluie':
    case 'helium':
      ch.gear = id;
      w.emit({ e: 'sound', name: 'gear' });
      return true;
    case 'marteau':
      startTool(w, ch, 'foreuse');
      return true;
    case 'chalumeau':
      startTool(w, ch, 'torche');
      return true;
    case 'basses':
      quake(w);
      return true;
    case 'plongeon':
      dive(w, ch);
      return true;
  }
  return false;
}
