/* Ce qui se lance et se comporte à sa façon : bulle de savon, boomerang, feu d'artifice, chewing-gum,
   boule de pétanque et boule disco. */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { airWind, stepBody } from '../world/physics';
import { GRAVITY, WIND_PUSH, type Projectile } from '../world/types';
import type { World } from '../world/world';
import { discoRay } from './guns';

const touching = (w: World, p: Projectile, grace: number) =>
  charsInCircle(w, p.x, p.y, p.r, p.age < grace ? p.owner : -1);

/** Bulle : vole lentement ; le pote attrapé (`tx` = son id + 1) monte avec elle puis tombe. */
export function updateBubble(w: World, p: Projectile): void {
  if (!p.tx) {
    p.x += p.vx + w.wind * 0.3;
    p.y += p.vy;
    const hit = touching(w, p, 14)[0];
    if (hit) {
      p.tx = hit.id + 1;
      p.fuse = 150;
      hit.state = 'air';
      hit.knocked = true;
      hit.rope = null;
      w.emit({ e: 'sound', name: 'bubble' });
    } else if (!w.terrain.circleFree(p.x, p.y, p.r) || p.age > 60 * 4) p.done = true;
    return;
  }
  const c = w.charById(p.tx - 1);
  if (!c || !c.alive || --p.fuse <= 0) {
    p.done = true;
    w.emit({ e: 'sound', name: 'pop' });
    return;
  }
  c.state = 'air';
  c.vx = w.wind * 0.6;
  c.vy = -1.15;
  p.x = c.x;
  p.y = c.y - 9;
}

/** Boomerang : freine dans sa direction de départ, revient, et cogne chaque pote une fois par passage. */
export function updateBoomerang(w: World, p: Projectile): void {
  // tx, ty : direction de départ ; bounces : potes déjà touchés (un bit par id)
  p.vx -= p.tx * 0.2 - w.wind * WIND_PUSH;
  p.vy -= p.ty * 0.2 - 0.012;
  p.x += p.vx;
  p.y += p.vy;
  p.angle += 0.45;
  const back = p.vx * p.tx + p.vy * p.ty < 0;
  for (const c of touching(w, p, 999)) {
    const bit = 1 << ((c.id % 15) + (back ? 15 : 0));
    if (p.bounces & bit) continue;
    p.bounces |= bit;
    hurt(c, 18, w.emit);
    c.vx += Math.sign(p.vx || 1) * 3;
    c.vy -= 2.8;
    c.state = 'air';
    c.knocked = true;
    c.y -= 1;
  }
  const home = w.charById(p.owner);
  if (back && home && Math.hypot(home.x - p.x, home.y - 8 - p.y) < 10) p.done = true;
  if (!w.terrain.circleFree(p.x, p.y, p.r) || p.age > 60 * 5) {
    p.done = true;
    w.emit({ e: 'bounce', x: p.x, y: p.y, v: 3 });
  }
}

/** Feu d'artifice : éclate en haut de sa course (ou au contact) en sept étincelles. */
export function updateRocket(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, {
    r: p.r,
    gravity: GRAVITY * 0.7,
    bounce: 0,
    friction: 0,
    wind: w.wind * WIND_PUSH * 0.8,
  });
  p.angle = Math.atan2(p.vy, p.vx);
  const top = p.age > 12 && p.vy >= 0;
  if (!(c.hit || top || touching(w, p, 12).length)) return;
  p.done = true;
  explode(w, p.x, p.y, c.hit ? 26 : 12, c.hit ? 22 : 6);
  w.emit({ e: 'sound', name: 'firework' });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (0.7 * i) / 6);
    w.addProjectile({
      kind: 'etincelle',
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 2.6 + p.vx * 0.3,
      vy: Math.sin(a) * 1.5 - 1.5,
      r: 2,
      owner: p.owner,
      age: 20,
    });
  }
}

/** Chewing-gum : colle au premier pote (`tx` = id + 1) ou au premier mur, explose 3 s plus tard. */
export function updateGum(w: World, p: Projectile): void {
  if (p.tx) {
    const c = w.charById(p.tx - 1);
    if (c && c.alive) {
      p.x = c.x + c.facing * 3;
      p.y = c.y - 8;
    }
  } else if (!p.rest) {
    const c = stepBody(p, w.terrain, {
      r: p.r,
      gravity: GRAVITY,
      bounce: 0,
      friction: 0,
      wind: w.wind * WIND_PUSH * 0.5,
    });
    p.angle += 0.2;
    const hit = touching(w, p, 12)[0];
    if (hit) p.tx = hit.id + 1;
    else if (c.hit) {
      p.rest = 1;
      p.vx = p.vy = 0;
    }
    if (hit || c.hit) {
      p.fuse = 180;
      w.emit({ e: 'sound', name: 'splat' });
    }
  }
  if (p.fuse > 0 && --p.fuse === 0) {
    p.done = true;
    explode(w, p.x, p.y, 40, 42);
  }
}

/** Boule de pétanque : roule, explose contre un pote ou une fois arrêtée. */
export function updateBoule(w: World, p: Projectile): void {
  const wind = airWind(p, w.terrain, p.r, w.wind * WIND_PUSH * 0.25);
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY * 1.2, bounce: 0.2, friction: 0.012, wind });
  p.angle += p.vx * 0.25;
  if (c.hit && c.speed > 2) w.emit({ e: 'bounce', x: p.x, y: p.y, v: c.speed });
  p.rest = Math.hypot(p.vx, p.vy) < 0.25 ? p.rest + 1 : 0;
  if (touching(w, p, 25).length || p.rest > 50 || p.age > 60 * 8) {
    p.done = true;
    explode(w, p.x, p.y, 44, 44);
  }
}

/** Boule disco : une fois posée (ou au bout de 2 s), elle tourne et tire des rayons pendant 4 s. */
export function updateDisco(w: World, p: Projectile): void {
  if (!p.rest) {
    const wind = airWind(p, w.terrain, p.r, w.wind * WIND_PUSH * 0.4);
    const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0.3, friction: 0.3, wind });
    if ((c.hit && Math.hypot(p.vx, p.vy) < 0.6) || p.age > 120) {
      p.rest = 1;
      p.vx = p.vy = 0;
      p.y -= 14;
      w.emit({ e: 'sound', name: 'disco' });
    }
    return;
  }
  p.rest++;
  p.angle += 0.12;
  if (p.rest % 24 === 0) for (let i = 0; i < 3; i++) discoRay(w, p.x, p.y, p.angle + (i * Math.PI * 2) / 3);
  if (p.rest > 60 * 4) {
    p.done = true;
    explode(w, p.x, p.y, 24, 18);
  }
}
