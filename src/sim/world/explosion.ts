/* Une explosion : cratère dans le terrain, dégâts et projection des personnages selon la distance,
   barils qui sautent à leur tour, mines déclenchées, caisses soufflées. */
import { hurt } from './character';
import { CHAR_R, type Character } from './types';
import type { World } from './world';

/** projectiles posés que le souffle déplace */
const PUSHED = ['bidon', 'cd', 'baril', 'or', 'ananas', 'tranche', 'taupe'];

export interface BoomOpts {
  carve?: boolean;
  /** force de projection (1 = normale) */
  knock?: number;
}

/** Centre du corps d'un personnage (le cercle de collision est au niveau des jambes). */
export const bodyCenter = (c: Character): { x: number; y: number } => ({ x: c.x, y: c.y - 8 });

function push(c: { vx: number; vy: number }, dx: number, dy: number, d: number, force: number): void {
  const len = Math.max(0.001, d);
  // un peu de hauteur en plus : les potes s'envolent plutôt qu'ils ne glissent
  c.vx += (dx / len) * force;
  c.vy += (dy / len) * force - force * 0.35;
}

export function explode(w: World, x: number, y: number, r: number, dmg: number, o: BoomOpts = {}): void {
  const carve = o.carve ?? true;
  if (carve) w.terrain.carve(x, y, r);
  w.emit({ e: 'boom', x, y, r, carve });
  const reach = r + 10;
  for (const c of w.chars) {
    if (!c.alive) continue;
    const b = bodyCenter(c);
    const d = Math.hypot(b.x - x, b.y - y);
    if (d >= reach) continue;
    const f = 1 - d / reach;
    if (c.state !== 'dead') hurt(c, Math.max(1, Math.round(dmg * (0.35 + 0.65 * f))), w.emit);
    push(c, b.x - x, b.y - y, d, (dmg / 7.5) * f * (o.knock ?? 1));
    if (c.state === 'rope') c.rope = null;
    c.still = 0;
    if (c.state !== 'dead') {
      c.state = 'air';
      c.knocked = true;
    }
    c.y -= 1;
  }
  for (const ob of w.objs) {
    if (!ob.alive) continue;
    const d = Math.hypot(ob.x - x, ob.y - y);
    if (d >= reach) continue;
    const f = 1 - d / reach;
    ob.hp -= dmg * f;
    ob.resting = false;
    ob.chute = false;
    push(ob, ob.x - x, ob.y - y, d, (dmg / 9) * f);
    if (ob.kind === 'mine') ob.triggered = true;
  }
  for (const p of w.projs) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < reach && !p.done && PUSHED.includes(p.kind))
      push(p, p.x - x, p.y - y, d, (dmg / 9) * (1 - d / reach));
  }
}

/** Les personnages touchés par un petit cercle (projectiles directs, coups). */
export function charsInCircle(w: World, x: number, y: number, r: number, except = -1): Character[] {
  return w.chars.filter((c) => {
    if (!c.alive || c.state === 'dead' || c.id === except) return false;
    const b = bodyCenter(c);
    return Math.hypot(b.x - x, b.y - y) < r + CHAR_R + 5;
  });
}
