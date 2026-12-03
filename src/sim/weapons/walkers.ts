/* Ce qui roule ou court au sol : la voiture téléguidée (pilotée pendant la phase « remote ») et le
   caribou furieux. Les deux montent les petites marches et sautent devant un mur. */
import { charsInCircle, explode } from '../world/explosion';
import { stepBody, supported } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import type { World } from '../world/world';

/** Un pas au sol dans la direction `tx` ; `hop` : sauter maintenant. */
function walk(w: World, p: Projectile, speed: number, hop: boolean): void {
  const dir = p.tx >= 0 ? 1 : -1;
  if (!(supported(p, w.terrain, p.r) && p.vy >= 0)) {
    stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0.1, friction: 0.3 });
    return;
  }
  p.vy = 0;
  let moved = false;
  for (let up = 0; up <= 5 && speed > 0; up++) {
    if (w.terrain.circleFree(p.x + dir * speed, p.y - up, p.r)) {
      p.x += dir * speed;
      p.y -= up;
      moved = true;
      break;
    }
  }
  if (hop || (!moved && speed > 0)) {
    p.vy = -4.3;
    p.vx = dir * 1.7;
    p.y -= 1;
  }
  p.angle = moved ? Math.sin(p.age * 0.6) * 0.06 : 0;
}

/** Explosion d'un engin télécommandé (FEU pendant la phase « remote »). */
export function detonate(w: World, p: Projectile): void {
  if (p.done) return;
  p.done = true;
  explode(w, p.x, p.y, 58, 56);
}

/** Voiture : `ty` = commandes du tour (1 : gauche, 2 : droite, 4 : saut demandé). */
export function updateCar(w: World, p: Projectile): void {
  if (p.ty & 1) p.tx = -1;
  if (p.ty & 2) p.tx = 1;
  const go = (p.ty & 3) !== 0;
  walk(w, p, go ? 1.9 : 0, (p.ty & 4) !== 0);
  p.ty &= 3;
  if (p.age > 60 * 9) detonate(w, p);
}

export function updateCaribou(w: World, p: Projectile): void {
  walk(w, p, 2.2, p.age % 110 === 0);
  const hit = charsInCircle(w, p.x, p.y - 4, 4, p.age < 40 ? p.owner : -1).length > 0;
  if (hit || p.age > 60 * 6) {
    p.done = true;
    explode(w, p.x, p.y, 58, 56);
  }
}
