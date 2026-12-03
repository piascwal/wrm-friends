/* Les tirs instantanés en ligne droite : lance-donuts, lasso, et les rayons de la boule disco. */
import { hurt } from '../world/character';
import { bodyCenter, charsInCircle, explode } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';

export interface Ray {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** longueur maximale */
  len: number;
  /** pote à ignorer (le tireur) */
  except: number;
}

/** Suit un rayon ; renvoie le point d'arrivée et le pote touché, s'il y en a un. */
export function castRay(w: World, r: Ray): { x: number; y: number; hit: Character | null; wall: boolean } {
  let x = r.x;
  let y = r.y;
  for (let i = 0; i < r.len; i++) {
    x += r.dx;
    y += r.dy;
    const hit = charsInCircle(w, x, y, 0, r.except)[0];
    if (hit) return { x, y, hit, wall: false };
    if (w.terrain.solid(x, y)) return { x, y, hit: null, wall: true };
  }
  return { x, y, hit: null, wall: false };
}

function knock(c: Character, vx: number, vy: number): void {
  c.vx += vx;
  c.vy += vy;
  c.state = 'air';
  c.knocked = true;
  c.y -= 1;
}

const aimRay = (ch: Character, len: number): Ray => {
  const b = bodyCenter(ch);
  const dx = Math.cos(ch.aim) * ch.facing;
  const dy = Math.sin(ch.aim);
  return { x: b.x + dx * 8, y: b.y + dy * 8, dx, dy, len, except: ch.id };
};

/** Lance-donuts : un tir qui fait mal. */
export function donut(w: World, ch: Character): void {
  const r = aimRay(ch, 900);
  const end = castRay(w, r);
  if (end.hit) {
    hurt(end.hit, 25, w.emit);
    knock(end.hit, r.dx * 3.2, r.dy * 3.2 - 1.6);
  } else if (end.wall) explode(w, end.x, end.y, 13, 18, { knock: 0.6 });
  w.emit({ e: 'shot', x0: r.x, y0: r.y, x1: end.x, y1: end.y });
}

/** Lasso : attrape le premier pote sur la ligne et le ramène vers soi. */
export function lasso(w: World, ch: Character): void {
  const r = aimRay(ch, 280);
  const end = castRay(w, r);
  w.emit({ e: 'rope', x0: r.x, y0: r.y, x1: end.x, y1: end.y });
  if (!end.hit) return;
  const t = end.hit;
  const d = Math.hypot(t.x - ch.x, t.y - ch.y);
  hurt(t, 8, w.emit);
  t.vx = 0;
  t.vy = 0;
  knock(t, -r.dx * Math.min(7.5, d / 22 + 2), -3.2 - r.dy * 2);
}

/** Un rayon de la boule disco, depuis (x, y), dans la direction `a`. */
export function discoRay(w: World, x: number, y: number, a: number): void {
  const r: Ray = { x, y, dx: Math.cos(a), dy: Math.sin(a), len: 220, except: -1 };
  const end = castRay(w, r);
  if (end.hit) {
    hurt(end.hit, 7, w.emit);
    knock(end.hit, r.dx * 1.4, -1.2);
  } else if (end.wall && w.terrain.carve(end.x, end.y, 4) > 0) w.emit({ e: 'dig', x: end.x, y: end.y, r: 4 });
  w.emit({
    e: 'beamray',
    x0: x,
    y0: y,
    x1: end.x,
    y1: end.y,
    hue: Math.round(((a * 180) / Math.PI + 720) % 360),
  });
}
