/* Le trampoline, posé près du pote. */
import type { Character } from '../world/types';
import type { World } from '../world/world';

const TRAMPOLINE_REACH = 170;

export function placeTrampoline(w: World, ch: Character, x: number, y: number): boolean {
  if (Math.hypot(x - ch.x, y - ch.y) > TRAMPOLINE_REACH || y > w.seaY - 10) return false;
  if (!w.terrain.circleFree(x, y, 8)) return false;
  w.addObject('trampoline', x, y, { r: 7, hp: 1e9 });
  w.emit({ e: 'sound', name: 'gear' });
  return true;
}
