/* Les forces qui agissent autour d'un point pendant quelques secondes : aimant, enceinte, souffleur,
   aspirateur à terre et trou noir. */
import { hurt } from '../world/character';
import { bodyCenter, explode } from '../world/explosion';
import { stepBody } from '../world/physics';
import { GRAVITY, type Character, type Projectile } from '../world/types';
import type { World } from '../world/world';

/** Pousse (f > 0) ou attire (f < 0) un pote, et le fait décoller s'il était posé. */
function shove(c: Character, dx: number, dy: number, f: number): void {
  const d = Math.max(1, Math.hypot(dx, dy));
  c.vx += (dx / d) * f;
  c.vy += (dy / d) * f;
  if (c.state === 'stand' || c.state === 'rope') {
    // petit saut : sinon le frottement au sol annule la poussée
    c.state = 'air';
    c.rope = null;
    c.y -= 1;
    c.vy = Math.min(c.vy, -1.4);
  }
  c.knocked = true;
}

function around(
  w: World,
  x: number,
  y: number,
  r: number,
): { c: Character; dx: number; dy: number; k: number }[] {
  const out = [];
  for (const c of w.living()) {
    const b = bodyCenter(c);
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if (d < r) out.push({ c, dx, dy, k: 1 - d / r });
  }
  return out;
}

/** Ce qui est posé au sol (aimant, enceinte) tombe comme un objet. */
function settle(w: World, p: Projectile): void {
  stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0.1, friction: 0.6 });
}

export function updateMagnet(w: World, p: Projectile): void {
  settle(w, p);
  if (p.age > 20)
    for (const { c, dx, dy, k } of around(w, p.x, p.y, 150)) {
      if (c.id !== p.owner && Math.hypot(dx, dy) > 10) shove(c, dx, dy, -0.3 * k - 0.08);
      c.vx = Math.max(-4, Math.min(4, c.vx));
      c.vy = Math.max(-4, Math.min(4, c.vy));
    }
  if (p.age > 200) {
    p.done = true;
    explode(w, p.x, p.y, 34, 30);
  }
}

export function updateSpeaker(w: World, p: Projectile): void {
  settle(w, p);
  if (p.age > 30 && p.age % 45 === 0) {
    w.emit({ e: 'pulse', x: p.x, y: p.y - 6, r: 110 });
    for (const { c, dx, dy, k } of around(w, p.x, p.y - 6, 110)) {
      if (c.id === p.owner) continue;
      hurt(c, 4, w.emit);
      shove(c, dx, dy - 20, 6.5 * k + 1);
    }
    if (++p.bounces >= 3) p.done = true;
  }
}

/** Souffleur et aspirateur : suivent leur pote ; `angle` = direction de visée au départ. */
export function updateBlower(w: World, p: Projectile): void {
  const ch = w.charById(p.owner);
  if (!ch || !ch.alive || ch.state === 'dead' || --p.fuse <= 0) {
    p.done = true;
    return;
  }
  ch.act = 'punch_light';
  ch.actT = 4;
  const b = bodyCenter(ch);
  const dx = Math.cos(p.angle) * ch.facing;
  const dy = Math.sin(p.angle);
  p.x = b.x + dx * 12;
  p.y = b.y + dy * 12;
  const reach = p.kind === 'souffle' ? 130 : 80;
  for (const { c, dx: ox, dy: oy } of around(w, b.x, b.y, reach)) {
    if (c.id === ch.id) continue;
    const along = ox * dx + oy * dy;
    const side = Math.abs(-ox * dy + oy * dx);
    if (along <= 0 || side > 14 + along * 0.4) continue;
    if (p.kind === 'souffle') shove(c, dx, dy - 0.3, 0.42);
    else shove(c, -dx, -dy, 0.12);
  }
  if (p.kind === 'aspi' && p.fuse % 4 === 0) {
    const dist = 14 + (120 - p.fuse) * 0.55;
    const x = b.x + dx * dist;
    const y = b.y + dy * dist;
    if (w.terrain.carve(x, y, 11) > 0) w.emit({ e: 'dig', x, y, r: 11 });
  }
}

/** Trou noir : avale la terre de plus en plus loin, attire les potes, puis explose. */
export function updateBlackHole(w: World, p: Projectile): void {
  const r = 8 + p.age / 4;
  if (p.age % 6 === 0 && w.terrain.carve(p.x, p.y, Math.min(48, r)) > 0)
    w.emit({ e: 'dig', x: p.x, y: p.y, r: Math.min(48, r) });
  for (const { c, dx, dy, k } of around(w, p.x, p.y, 170)) shove(c, dx, dy, -0.35 * k);
  if (p.age > 170) {
    p.done = true;
    explode(w, p.x, p.y, 56, 48);
  }
}
