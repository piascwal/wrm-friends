/* Le castor fou : il fonce droit devant, saute les obstacles, et explose quand on tire à nouveau,
   au bout de 8 secondes, ou s'il tombe à l'eau. */
import { explode } from '../world/explosion';
import { stepBody, supported } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import type { World } from '../world/world';

const SPEED = 1.3;
const R = 5;

/** Fait exploser le castor (tir à nouveau). */
export function detonate(w: World, p: Projectile): void {
  if (p.done) return;
  p.done = true;
  explode(w, p.x, p.y, 64, 62);
}

export function updateCastor(w: World, p: Projectile): void {
  const dir = p.tx >= 0 ? 1 : -1;
  if (supported(p, w.terrain, R) && p.vy >= 0) {
    p.vy = 0;
    // marche : monte les petites marches, saute devant un mur
    let moved = false;
    for (let up = 0; up <= 5; up++) {
      if (w.terrain.circleFree(p.x + dir * SPEED, p.y - up, R)) {
        p.x += dir * SPEED;
        p.y -= up;
        moved = true;
        break;
      }
    }
    if (!moved || p.age % 150 === 0) {
      p.vy = -4.2;
      p.vx = dir * 1.6;
      p.y -= 1;
    }
    p.angle = Math.sin(p.age * 0.5) * 0.1;
  } else {
    stepBody(p, w.terrain, { r: R, gravity: GRAVITY, bounce: 0.1, friction: 0.3 });
  }
  if (p.age > 60 * 8) detonate(w, p);
}
