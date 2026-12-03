/* Le corps à corps : uppercut, coup de palme, coup de poêle et pichenette. */
import { hurt } from '../world/character';
import { bodyCenter, charsInCircle } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';
import { aimDir } from './movers';

export type MeleeKind = 'uppercut' | 'dauphin' | 'poele' | 'pichenette';

export function melee(w: World, ch: Character, kind: MeleeKind): void {
  const b = bodyCenter(ch);
  const d = kind === 'dauphin' ? aimDir(ch) : { x: ch.facing, y: 0 };
  for (const t of charsInCircle(w, b.x + d.x * 14, b.y + d.y * 14, 9, ch.id)) {
    if (kind === 'uppercut') {
      hurt(t, 28, w.emit);
      t.vx = ch.facing * 1.6;
      t.vy = -8.5;
    } else if (kind === 'dauphin') {
      hurt(t, 30, w.emit);
      t.vx = d.x * 11;
      t.vy = d.y * 11 - 2;
    } else if (kind === 'poele') {
      hurt(t, Math.max(1, Math.ceil(t.hp / 2)), w.emit);
      t.vx = ch.facing * 2;
      t.vy = -3;
      w.emit({ e: 'sound', name: 'gong' });
    } else {
      t.vx = ch.facing * 3.4;
      t.vy = -2.4;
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
