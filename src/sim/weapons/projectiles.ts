/* Le vol des projectiles, selon leur sorte : à l'impact (pile, étincelle), à minuterie (bidon, baril),
   qui rebondit (frisbee). Les autres sortes ont leur module. */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { airWind, stepBody } from '../world/physics';
import { GRAVITY, WIND_PUSH, type Projectile } from '../world/types';
import type { World } from '../world/world';
import { updateBlackHole, updateMagnet, updateSpeaker } from './fields';
import { updateAnvil, updateBalloon, updateSandbag, updateStorm } from './sky';
import {
  updateBoomerang,
  updateBoule,
  updateBubble,
  updateDisco,
  updateGum,
  updateRocket,
} from './throwables';
import { updateDrone, updateTorch } from './travel';
import { updateCar, updateCaribou } from './walkers';

function touchesChar(w: World, p: Projectile): boolean {
  return charsInCircle(w, p.x, p.y, p.r, p.age < 12 ? p.owner : -1).length > 0;
}

function impact(w: World, p: Projectile, r: number, dmg: number, wind: number): void {
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0, friction: 0, wind: w.wind * wind });
  p.angle = Math.atan2(p.vy, p.vx);
  if (c.hit || touchesChar(w, p)) {
    p.done = true;
    explode(w, p.x, p.y, r, dmg);
  }
}

function timed(w: World, p: Projectile, r: number, dmg: number, bounce: number, friction: number): void {
  const wind = p.kind === 'bidon' ? airWind(p, w.terrain, p.r, w.wind * WIND_PUSH * 0.6) : 0;
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce, friction, wind });
  p.angle += p.vx * 0.12;
  if (c.hit && c.speed > 1.5) w.emit({ e: 'bounce', x: p.x, y: p.y, v: c.speed });
  if (c.hit && c.ny < -0.5 && Math.hypot(p.vx, p.vy) < 0.3) {
    p.vx = p.vy = 0;
    p.rest++;
  } else if (!c.hit) p.rest = 0;
  if (p.fuse >= 0 && --p.fuse <= 0) {
    p.done = true;
    explode(w, p.x, p.y, r, dmg);
  }
}

function frisbee(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, {
    r: p.r,
    gravity: 0.035,
    bounce: 0.92,
    friction: 0.02,
    wind: w.wind * WIND_PUSH * 1.3,
  });
  p.angle += 0.4;
  if (c.hit) {
    p.bounces++;
    w.emit({ e: 'bounce', x: p.x, y: p.y, v: c.speed });
  }
  const hit = charsInCircle(w, p.x, p.y, p.r + 2, p.age < 12 ? p.owner : -1);
  for (const ch of hit) {
    hurt(ch, 24, w.emit);
    ch.vx += p.vx * 0.7;
    ch.vy += p.vy * 0.5 - 3;
    ch.state = 'air';
    ch.knocked = true;
    p.done = true;
  }
  if (p.bounces > 5 || p.age > 60 * 5 || Math.hypot(p.vx, p.vy) < 0.8) p.done = true;
}

export function updateProjectile(w: World, p: Projectile): void {
  p.age++;
  switch (p.kind) {
    case 'pile':
      return impact(w, p, 46, 48, WIND_PUSH);
    case 'etincelle':
      return impact(w, p, 18, 14, WIND_PUSH * 0.5);
    case 'bidon':
      return timed(w, p, 46, 46, 0.45, 0.12);
    case 'baril':
      return timed(w, p, 70, 68, 0.15, 0.5);
    case 'frisbee':
      return frisbee(w, p);
    case 'bulle':
      return updateBubble(w, p);
    case 'boomerang':
      return updateBoomerang(w, p);
    case 'fusee':
      return updateRocket(w, p);
    case 'chewing':
      return updateGum(w, p);
    case 'petanque':
      return updateBoule(w, p);
    case 'disco':
      return updateDisco(w, p);
    default:
      return updateOther(w, p);
  }
}

function updateOther(w: World, p: Projectile): void {
  switch (p.kind) {
    case 'nuage':
      return updateStorm(w, p);
    case 'montgolfiere':
      return updateBalloon(w, p);
    case 'sac':
      return updateSandbag(w, p);
    case 'enclume':
      return updateAnvil(w, p);
    case 'voiture':
      return updateCar(w, p);
    case 'caribou':
      return updateCaribou(w, p);
    case 'aimant':
      return updateMagnet(w, p);
    case 'enceinte':
      return updateSpeaker(w, p);
    case 'chalumeau':
      return updateTorch(w, p);
    case 'drone':
      return updateDrone(w, p);
    case 'supporters':
      // le chant des supporters annonce l'explosion
      if (p.fuse === 70) w.emit({ e: 'say', text: 'Allez, allez, allez !' });
      return timed(w, p, 110, 85, 0.25, 0.35);
    case 'trounoir':
      return updateBlackHole(w, p);
  }
}

export function updateProjectiles(w: World): void {
  for (const p of w.projs) {
    if (p.done) continue;
    updateProjectile(w, p);
    const out = p.x < -600 || p.x > w.terrain.w + 600 || p.y > w.seaY + 6;
    if (!p.done && out) {
      p.done = true;
      if (p.y > w.seaY) w.emit({ e: 'splash', x: p.x, y: w.seaY, big: false });
    }
  }
  w.projs = w.projs.filter((p) => !p.done);
}
