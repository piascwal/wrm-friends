/* Les outils : trampoline, échangeur, skate, conque des marées, et le départ des outils qui suivent le
   pote (souffleur, aspirateur). */
import { bodyCenter } from '../world/explosion';
import { CHAR_R, type Character } from '../world/types';
import type { World } from '../world/world';

const TRAMPOLINE_REACH = 170;
export const MAREE_RISE = 30;

export function placeTrampoline(w: World, ch: Character, x: number, y: number): boolean {
  if (Math.hypot(x - ch.x, y - ch.y) > TRAMPOLINE_REACH || y > w.seaY - 10) return false;
  if (!w.terrain.circleFree(x, y, 8)) return false;
  w.addObject('trampoline', x, y, { r: 7, hp: 1e9 });
  w.emit({ e: 'sound', name: 'gear' });
  return true;
}

/** Échangeur : le pote le plus proche du point touché prend ta place, et toi la sienne. */
export function swap(w: World, ch: Character, x: number, y: number): boolean {
  const t = w
    .living()
    .filter((c) => c.id !== ch.id && Math.hypot(c.x - x, c.y - 10 - y) < 26)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!t) return false;
  w.emit({ e: 'teleport', x0: ch.x, y0: ch.y, x1: t.x, y1: t.y });
  w.emit({ e: 'teleport', x0: t.x, y0: t.y, x1: ch.x, y1: ch.y });
  [ch.x, t.x] = [t.x, ch.x];
  [ch.y, t.y] = [t.y, ch.y];
  for (const c of [ch, t]) {
    c.vx = c.vy = 0;
    c.state = 'air';
    c.rope = null;
  }
  return true;
}

/** Souffleur (`souffle`) ou aspirateur (`aspi`) : un outil qui suit le pote pendant 2 s. */
export function startBlower(w: World, ch: Character, kind: 'souffle' | 'aspi'): void {
  const b = bodyCenter(ch);
  w.addProjectile({ kind, x: b.x, y: b.y, angle: ch.aim, fuse: 120, owner: ch.id, r: CHAR_R });
  w.emit({ e: 'sound', name: kind === 'souffle' ? 'wind' : 'drill' });
}

export function raiseTide(w: World): void {
  w.seaY -= MAREE_RISE;
  w.emit({ e: 'say', text: 'La mer monte !' });
  w.emit({ e: 'sound', name: 'conch' });
}
