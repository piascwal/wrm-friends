/* Les bêtes qui marchent : le castor fou (télécommandé), les moutons (minuterie) et le caribou (charge
   jusqu'au premier pote). Toutes montent les petites marches et sautent devant un mur. */
import { charsInCircle, explode } from '../world/explosion';
import { stepBody, supported } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import type { World } from '../world/world';

/** Un pas de marche ; renvoie true si la bête est au sol. */
function walk(w: World, p: Projectile, speed: number, r: number, hopEvery: number): boolean {
  const dir = p.tx >= 0 ? 1 : -1;
  if (!(supported(p, w.terrain, r) && p.vy >= 0)) {
    stepBody(p, w.terrain, { r, gravity: GRAVITY, bounce: 0.1, friction: 0.3 });
    return false;
  }
  p.vy = 0;
  let moved = false;
  for (let up = 0; up <= 5; up++) {
    if (w.terrain.circleFree(p.x + dir * speed, p.y - up, r)) {
      p.x += dir * speed;
      p.y -= up;
      moved = true;
      break;
    }
  }
  if (!moved || p.age % hopEvery === 0) {
    p.vy = -4.2;
    p.vx = dir * 1.6;
    p.y -= 1;
  }
  p.angle = Math.sin(p.age * 0.5) * 0.1;
  return true;
}

/** Fait exploser une bête télécommandée (FEU pendant la phase « remote »). */
export function detonate(w: World, p: Projectile): void {
  if (p.done) return;
  p.done = true;
  if (p.kind === 'goeland') explode(w, p.x, p.y, 56, 52);
  else explode(w, p.x, p.y, 64, 62);
}

export function updateCastor(w: World, p: Projectile): void {
  walk(w, p, 1.3, 5, 150);
  if (p.age > 60 * 8) detonate(w, p);
}

export function updateMouton(w: World, p: Projectile): void {
  walk(w, p, 1.05, 5, 70 + (p.id % 4) * 20);
  if (--p.fuse <= 0) {
    p.done = true;
    explode(w, p.x, p.y, 46, 44);
  }
}

export function updateCaribou(w: World, p: Projectile): void {
  walk(w, p, 2.2, 6, 110);
  const hit = charsInCircle(w, p.x, p.y - 4, 4, p.age < 40 ? p.owner : -1).length > 0;
  if (hit || p.age > 60 * 6) {
    p.done = true;
    explode(w, p.x, p.y, 58, 56);
  }
}
