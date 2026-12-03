/* Les outils : téléporteur, planche, marteau-piqueur, chalumeau, parapluie, hélium, caisson de basses
   et super-plongeon. */
import { bodyCenter } from '../world/explosion';
import { unstick } from '../world/physics';
import { CHAR_R, type Character } from '../world/types';
import type { World } from '../world/world';
import { aimDir } from './movers';

export const BEAM_HALF = 34;
const TOOL_TIME = 60 * 3;

export function teleport(w: World, ch: Character, x: number, y: number): boolean {
  if (y > w.seaY - 10 || !w.terrain.circleFree(x, y, CHAR_R + 2) || w.terrain.solid(x, y - 18)) return false;
  w.emit({ e: 'teleport', x0: ch.x, y0: ch.y, x1: x, y1: y });
  ch.x = x;
  ch.y = y;
  ch.vx = ch.vy = 0;
  ch.state = 'air';
  return true;
}

export function beam(w: World, ch: Character, x: number, y: number): boolean {
  if (Math.hypot(x - ch.x, y - ch.y) > 170) return false;
  // la planche ne peut pas enfermer quelqu'un
  if (w.living().some((c) => Math.hypot(c.x - x, c.y - 8 - y) < BEAM_HALF * 0.6)) return false;
  w.terrain.fillBeam(x, y, BEAM_HALF, 4, ch.aim * 0.9);
  w.emit({ e: 'beam', x, y, angle: ch.aim * 0.9 });
  for (const c of w.chars) unstick(c, w.terrain, CHAR_R, 12);
  return true;
}

/** Marteau-piqueur (`foreuse`) ou chalumeau (`torche`) : un outil qui suit le pote pendant 3 s. */
export function startTool(w: World, ch: Character, kind: 'foreuse' | 'torche'): void {
  w.addProjectile({ kind, x: ch.x, y: ch.y, fuse: TOOL_TIME, owner: ch.id, r: 2 });
  w.emit({ e: 'sound', name: 'drill' });
}

/** Caisson de basses : tout le monde décolle un peu. */
export function quake(w: World): void {
  w.emit({ e: 'quake' });
  for (const c of w.chars) {
    if (!c.alive || c.state === 'dead') continue;
    c.rope = null;
    c.state = 'air';
    c.knocked = true;
    c.vx += w.rng.range(-2.6, 2.6);
    c.vy = -w.rng.range(2.2, 4.2);
    c.y -= 1;
  }
  for (const o of w.objs) {
    o.resting = false;
    o.vx += w.rng.range(-1.5, 1.5);
    o.vy = -w.rng.range(1, 3);
  }
}

/** Super-plongeon : le pote devient le projectile ; il ne survit pas à l'arrivée. */
export function dive(w: World, ch: Character): void {
  const d = aimDir(ch);
  const b = bodyCenter(ch);
  ch.hp = 0;
  ch.state = 'dead';
  ch.still = 99;
  ch.rope = null;
  w.addProjectile({ kind: 'plongeon', x: b.x, y: b.y, vx: d.x * 6.5, vy: d.y * 6.5, r: 6, owner: ch.id });
}
