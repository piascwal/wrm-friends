/* Ce qui vient du ciel : le nuage d'orage, la montgolfière et ses sacs de sable, l'enclume. */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { stepBody } from '../world/physics';
import { GRAVITY, WIND_PUSH, type Character, type Projectile } from '../world/types';
import type { World } from '../world/world';
import { castRay } from './guns';

export function startStorm(w: World, ch: Character, x: number, y: number): void {
  w.addProjectile({ kind: 'nuage', x, y: Math.max(20, y - 150), owner: ch.id, r: 0 });
}

/** Nuage : quatre éclairs, sur le pote le plus proche sous lui (sinon droit vers le sol). */
export function updateStorm(w: World, p: Projectile): void {
  p.x += w.wind * 0.25;
  if (p.age < 40 || p.age % 40 !== 0) return;
  const under = w
    .living()
    .filter((c) => c.y > p.y && Math.abs(c.x - p.x) < 70)
    .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  const tx = under ? under.x : p.x;
  const len = Math.hypot(tx - p.x, 400);
  const end = castRay(w, { x: p.x, y: p.y + 10, dx: (tx - p.x) / len, dy: 400 / len, len: 900, except: -1 });
  w.emit({ e: 'zap', x0: p.x, y0: p.y + 8, x1: end.x, y1: end.y });
  if (end.hit) {
    hurt(end.hit, 16, w.emit);
    end.hit.vy -= 2.5;
    end.hit.state = 'air';
    end.hit.knocked = true;
  } else if (end.wall) explode(w, end.x, end.y, 16, 10);
  if (++p.bounces >= 4) p.done = true;
}

/** Montgolfière : dérive avec le vent, lâche un sac de sable toutes les 50 images. */
export function updateBalloon(w: World, p: Projectile): void {
  p.x += p.tx * 0.7 + w.wind * 1.6;
  p.y = 40 + Math.sin(p.age * 0.03) * 6;
  if (p.age > 50 && p.age % 50 === 0 && p.bounces < 5) {
    p.bounces++;
    w.addProjectile({
      kind: 'sac',
      x: p.x,
      y: p.y + 24,
      vx: p.tx * 0.7 + w.wind * 1.6,
      owner: p.owner,
      r: 4,
    });
  }
  if (p.bounces >= 5 && p.age % 50 === 30) p.done = true;
}

export function updateSandbag(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, {
    r: p.r,
    gravity: GRAVITY,
    bounce: 0,
    friction: 0,
    wind: w.wind * WIND_PUSH * 0.5,
  });
  p.angle += 0.05;
  if (c.hit || charsInCircle(w, p.x, p.y, p.r).length) {
    p.done = true;
    explode(w, p.x, p.y, 30, 26);
  }
}

/** Enclume : tombe tout droit, traverse jusqu'à 160 px de terre, assomme le premier pote. */
export function updateAnvil(w: World, p: Projectile): void {
  const inGround = !w.terrain.circleFree(p.x, p.y, 8);
  p.vy = inGround ? 3 : Math.min(12, p.vy + GRAVITY * 1.5);
  p.y += p.vy;
  if (inGround) {
    p.rest += p.vy;
    if (w.terrain.carve(p.x, p.y, 9) > 0) w.emit({ e: 'dig', x: p.x, y: p.y, r: 9 });
  }
  const hit = charsInCircle(w, p.x, p.y, 6)[0];
  if (hit) {
    hurt(hit, 40, w.emit);
    hit.vy = 3;
    hit.state = 'air';
    hit.knocked = true;
    w.emit({ e: 'sound', name: 'clang' });
    p.done = true;
  } else if (p.rest > 160) {
    p.done = true;
    w.emit({ e: 'sound', name: 'clang' });
  }
}
