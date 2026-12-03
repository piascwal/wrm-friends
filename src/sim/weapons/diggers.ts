/* Ce qui creuse sans tout faire sauter : la taupe foreuse, le marteau-piqueur et le chalumeau (ces
   deux-là suivent le pote qui les tient), et les flammes de la sauce piquante et du barbecue. */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { stepBody } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import { stepWalk } from '../world/walk';
import type { World } from '../world/world';

function dig(w: World, x: number, y: number, r: number): void {
  if (w.terrain.carve(x, y, r) > 0) w.emit({ e: 'dig', x, y, r });
}

/** Taupe : vole comme une grenade, puis creuse en ligne droite dès qu'elle touche le sol. */
export function updateTaupe(w: World, p: Projectile): void {
  if (!p.rest) {
    const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0, friction: 0 });
    p.angle = Math.atan2(p.vy, p.vx);
    if (c.hit) {
      p.rest = 1;
      w.emit({ e: 'sound', name: 'drill' });
    }
    return;
  }
  p.rest++;
  p.x += Math.cos(p.angle) * 0.9;
  p.y += Math.sin(p.angle) * 0.9 + 0.08;
  if (p.rest % 3 === 0) dig(w, p.x, p.y, 7);
  const hit = charsInCircle(w, p.x, p.y, 2).length > 0;
  if (hit || p.rest > 60 * 2.6) {
    p.done = true;
    explode(w, p.x, p.y, 48, 48);
  }
}

/** Marteau-piqueur (`foreuse`) et chalumeau (`torche`) : ils suivent leur pote. */
export function updateTool(w: World, p: Projectile): void {
  const ch = w.charById(p.owner);
  if (!ch || !ch.alive || ch.state === 'dead' || --p.fuse <= 0) {
    p.done = true;
    return;
  }
  ch.act = p.kind === 'foreuse' ? 'crouch' : 'punch_light';
  ch.actT = 4;
  if (p.kind === 'foreuse') {
    p.x = ch.x;
    p.y = ch.y + 6;
    if (p.fuse % 4 === 0) dig(w, ch.x, ch.y + 4, 8);
    return;
  }
  p.x = ch.x + ch.facing * 10;
  p.y = ch.y - 5;
  if (p.fuse % 3 === 0) dig(w, p.x, p.y, 9);
  if (ch.state === 'stand' && p.fuse % 2 === 0) stepWalk(ch, w.terrain, ch.facing);
  if (p.fuse % 10 === 0) for (const t of charsInCircle(w, p.x, p.y, 4, ch.id)) hurt(t, 2, w.emit);
}

/** Une flamme : tombe, se pose, brûle les potes qui marchent dessus, puis s'éteint. */
export function updateFlame(w: World, p: Projectile): void {
  if (!p.rest) {
    const c = stepBody(p, w.terrain, {
      r: p.r,
      gravity: GRAVITY * 0.8,
      bounce: 0.1,
      friction: 0.6,
      wind: w.wind * 0.01,
    });
    if (c.hit && c.ny < -0.3) p.rest = 1;
  }
  if (p.age % 6 === 0) for (const t of charsInCircle(w, p.x, p.y, 0)) hurt(t, 1, w.emit);
  if (p.rest && p.age % 40 === 0) dig(w, p.x, p.y + 1, 3);
  if (--p.fuse <= 0) p.done = true;
}

/** Des flammes jaillissent d'un point (bouteille brisée). */
export function spawnFlames(w: World, x: number, y: number, n: number, owner: number): void {
  for (let i = 0; i < n; i++) {
    w.addProjectile({
      kind: 'flamme',
      x,
      y: y - 3,
      vx: w.rng.range(-2.2, 2.2),
      vy: -w.rng.range(1, 3.5),
      r: 2,
      fuse: 200 + w.rng.int(0, 120),
      owner,
    });
  }
}
