/* Les projectiles qui volent à leur façon : flèche à ventouse, bouteille de sauce, météore, goéland
   téléguidé et super-plongeon (le pote lui-même). */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { stepBody } from '../world/physics';
import { GRAVITY, type Projectile } from '../world/types';
import type { World } from '../world/world';
import { spawnFlames } from './diggers';

const touches = (w: World, p: Projectile, grace: number) =>
  charsInCircle(w, p.x, p.y, p.r, p.age < grace ? p.owner : -1);

/** Flèche : peu de gravité, pas de vent ; pousse fort le pote touché, sans explosion. */
export function updateArrow(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY * 0.35, bounce: 0, friction: 0 });
  p.angle = Math.atan2(p.vy, p.vx);
  const hit = touches(w, p, 10)[0];
  if (hit) {
    hurt(hit, 15, w.emit);
    hit.vx += Math.sign(p.vx || 1) * 4.8;
    hit.vy -= 2.6;
    hit.state = 'air';
    hit.knocked = true;
    hit.y -= 1;
    p.done = true;
    w.emit({ e: 'sound', name: 'thwack' });
  } else if (c.hit) {
    p.done = true;
    w.emit({ e: 'bounce', x: p.x, y: p.y, v: 3 });
  }
}

/** Bouteille de sauce piquante : se brise au contact et répand des flammes. */
export function updateSauce(w: World, p: Projectile): void {
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0, friction: 0, wind: w.wind * 0.03 });
  p.angle += 0.25;
  if (c.hit || touches(w, p, 12).length) {
    p.done = true;
    explode(w, p.x, p.y, 14, 10, { knock: 0.4 });
    spawnFlames(w, p.x, p.y, 14, p.owner);
  }
}

export function updateMeteor(w: World, p: Projectile): void {
  if (p.fuse > 0) {
    // en attente de son tour de tomber, très haut au-dessus de la carte
    p.fuse--;
    return;
  }
  const c = stepBody(p, w.terrain, { r: p.r, gravity: GRAVITY, bounce: 0, friction: 0 });
  p.angle = Math.atan2(p.vy, p.vx);
  if (c.hit || touches(w, p, 0).length) {
    p.done = true;
    explode(w, p.x, p.y, 38, 32);
  }
}

/** Goéland téléguidé : vitesse constante, `tx` = virage demandé (-1, 0, 1). */
export function updateGull(w: World, p: Projectile): void {
  p.angle += p.tx * 0.065;
  p.x += Math.cos(p.angle) * 3.1 + w.wind * 0.4;
  p.y += Math.sin(p.angle) * 3.1;
  const blocked = p.age > 6 && !w.terrain.circleFree(p.x, p.y, p.r);
  if (blocked || touches(w, p, 20).length || p.age > 60 * 7) {
    p.done = true;
    explode(w, p.x, p.y, 56, 52);
  }
}

/** Super-plongeon : le pote fonce en ligne droite et explose au premier obstacle. */
export function updateDive(w: World, p: Projectile): void {
  const ch = w.charById(p.owner);
  p.vy += GRAVITY * 0.12;
  p.x += p.vx;
  p.y += p.vy;
  p.angle = Math.atan2(p.vy, p.vx);
  if (ch) {
    ch.x = p.x;
    ch.y = p.y + 8;
    ch.vx = ch.vy = 0;
  }
  const blocked = !w.terrain.circleFree(p.x, p.y, p.r);
  if (blocked || touches(w, p, 999).length || p.age > 60 * 5) {
    p.done = true;
    explode(w, p.x, p.y, 70, 66);
    if (ch) {
      ch.still = 0;
      w.emit({ e: 'death', id: ch.id, x: ch.x, y: ch.y });
    }
  }
}
