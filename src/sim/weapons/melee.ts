/* Le corps à corps : uppercut et gifle tournante. */
import { hurt } from '../world/character';
import { bodyCenter, charsInCircle } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';

export type MeleeKind = 'uppercut' | 'gifle';

export function melee(w: World, ch: Character, kind: MeleeKind): void {
  const b = bodyCenter(ch);
  const sides: (1 | -1)[] = kind === 'gifle' ? [1, -1] : [ch.facing];
  for (const side of sides) {
    for (const t of charsInCircle(w, b.x + side * 14, b.y, 9, ch.id)) {
      if (kind === 'uppercut') {
        hurt(t, 28, w.emit);
        t.vx = side * 1.6;
        t.vy = -8.5;
      } else {
        hurt(t, 20, w.emit);
        t.vx = side * 5;
        t.vy = -3;
        w.emit({ e: 'sound', name: 'slap' });
      }
      t.state = 'air';
      t.knocked = true;
      t.y -= 2;
    }
  }
  if (kind === 'uppercut') {
    ch.state = 'air';
    ch.vx = ch.facing * 1;
    ch.vy = -6;
    ch.y -= 2;
  }
}
