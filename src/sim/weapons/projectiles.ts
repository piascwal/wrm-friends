/* Le vol des projectiles, selon leur sorte : à l'impact (pile, minidisc, œuf), à minuterie (bidon,
   boîtier CD, ananas, baril), à tête chercheuse (pigeon), qui creuse (vache), qui rebondit (frisbee),
   au repos (tonneau en or). Les autres sortes ont leur module. */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { stepBody } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import type { World } from '../world/world';
import { updateTaupe, updateTool, updateFlame } from './diggers';
import { updateArrow, updateDive, updateGull, updateMeteor, updateSauce } from './flyers';
import { updateCaribou, updateCastor, updateMouton } from './walkers';

const WIND_PUSH = 0.045;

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
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce, friction });
  p.angle += p.vx * 0.12;
  if (c.hit && c.speed > 1.5) w.emit({ e: 'bounce', x: p.x, y: p.y, v: c.speed });
  if (c.hit && c.ny < -0.5 && Math.hypot(p.vx, p.vy) < 0.3) {
    p.vx = p.vy = 0;
    p.rest++;
  } else if (!c.hit) p.rest = 0;
  if (p.fuse >= 0 && --p.fuse <= 0) {
    p.done = true;
    explode(w, p.x, p.y, r, dmg);
    if (p.kind === 'cd') scatter(w, p, 'disc', 1.3);
    if (p.kind === 'ananas') scatter(w, p, 'tranche', 1.6);
  }
}

/** Le boîtier CD éclate en cinq minidiscs, l'ananas en cinq tranches (à minuterie). */
function scatter(w: World, p: Projectile, kind: string, spread: number): void {
  for (let i = 0; i < 5; i++) {
    w.addProjectile({
      kind,
      x: p.x,
      y: p.y - 6,
      vx: (i - 2) * spread + w.rng.range(-0.4, 0.4),
      vy: -4.5 - w.rng.range(0, 2.2),
      r: kind === 'disc' ? 2 : 3,
      fuse: kind === 'tranche' ? 60 + i * 12 : -1,
      owner: p.owner,
      age: 20,
    });
  }
}

function pigeon(w: World, p: Projectile): void {
  if (p.age > 30) {
    // vire vers la cible, à vitesse constante
    const want = Math.atan2(p.ty - p.y, p.tx - p.x);
    const cur = Math.atan2(p.vy, p.vx);
    let d = want - cur;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const turn = Math.max(-0.09, Math.min(0.09, d));
    const sp = Math.min(7.5, Math.hypot(p.vx, p.vy) + 0.15);
    p.vx = Math.cos(cur + turn) * sp;
    p.vy = Math.sin(cur + turn) * sp - GRAVITY;
  }
  impact(w, p, 44, 46, p.age > 30 ? 0 : WIND_PUSH);
  if (p.age > 60 * 8 && !p.done) {
    p.done = true;
    explode(w, p.x, p.y, 44, 46);
  }
}

function vache(w: World, p: Projectile): void {
  p.vy = Math.min(p.vy + GRAVITY, 9);
  p.y += p.vy;
  p.x += p.vx;
  p.angle = Math.sin(p.age * 0.15) * 0.25;
  if (p.y > 0 && (!w.terrain.circleFree(p.x, p.y, 12) || touchesChar(w, p))) {
    explode(w, p.x, p.y + 6, 50, 44);
    p.bounces++;
    p.vy = -1.8;
    if (p.bounces >= 6) p.done = true;
  }
}

function frisbee(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, { r: p.r, gravity: 0.035, bounce: 0.92, friction: 0.02 });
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

function golden(w: World, p: Projectile): void {
  timed(w, p, 0, 0, 0.4, 0.15);
  if (p.rest > 70 || p.age > 60 * 9) {
    p.done = true;
    explode(w, p.x, p.y, 100, 95);
  }
}

export function updateProjectile(w: World, p: Projectile): void {
  p.age++;
  switch (p.kind) {
    case 'pile':
      return impact(w, p, 46, 48, WIND_PUSH);
    case 'disc':
      return impact(w, p, 20, 17, 0);
    case 'oeuf':
      return impact(w, p, 28, 24, WIND_PUSH * 0.5);
    case 'bidon':
      return timed(w, p, 46, 46, 0.45, 0.12);
    case 'cd':
      return timed(w, p, 34, 28, 0.45, 0.12);
    case 'baril':
      return timed(w, p, 70, 68, 0.15, 0.5);
    case 'pigeon':
      return pigeon(w, p);
    case 'vache':
      return vache(w, p);
    case 'frisbee':
      return frisbee(w, p);
    case 'or':
      return golden(w, p);
    default:
      return updateOther(w, p);
  }
}

function updateOther(w: World, p: Projectile): void {
  switch (p.kind) {
    case 'ananas':
      return timed(w, p, 52, 50, 0.4, 0.12);
    case 'tranche':
      return timed(w, p, 30, 28, 0.5, 0.1);
    case 'castor':
      return updateCastor(w, p);
    case 'mouton':
      return updateMouton(w, p);
    case 'caribou':
      return updateCaribou(w, p);
    case 'fleche':
      return updateArrow(w, p);
    case 'sauce':
      return updateSauce(w, p);
    case 'flamme':
      return updateFlame(w, p);
    case 'taupe':
      return updateTaupe(w, p);
    case 'foreuse':
    case 'torche':
      return updateTool(w, p);
    case 'goeland':
      return updateGull(w, p);
    case 'meteore':
      return updateMeteor(w, p);
    case 'plongeon':
      return updateDive(w, p);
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
