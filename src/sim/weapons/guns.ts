/* Les tirs instantanés en ligne droite : lance-donuts (gros impact) et pistolet à bouchons (rafale). */
import { hurt } from '../world/character';
import { bodyCenter, charsInCircle, explode } from '../world/explosion';
import type { Character } from '../world/types';
import type { World } from '../world/world';

interface Ray {
  angle: number;
  dmg: number;
  push: number;
  /** rayon du trou dans le terrain */
  hole: number;
}

function ray(w: World, ch: Character, r: Ray): void {
  const dx = Math.cos(r.angle) * ch.facing;
  const dy = Math.sin(r.angle);
  const b = bodyCenter(ch);
  let x = b.x + dx * 8;
  let y = b.y + dy * 8;
  for (let i = 0; i < 900; i++) {
    x += dx;
    y += dy;
    const hit = charsInCircle(w, x, y, 0, ch.id)[0];
    if (hit) {
      hurt(hit, r.dmg, w.emit);
      hit.vx += dx * r.push;
      hit.vy += dy * r.push - r.push * 0.5;
      hit.state = 'air';
      hit.knocked = true;
      break;
    }
    if (w.terrain.solid(x, y)) {
      if (r.hole > 6) explode(w, x, y, r.hole, 18, { knock: 0.6 });
      else if (w.terrain.carve(x, y, r.hole) > 0) w.emit({ e: 'dig', x, y, r: r.hole });
      break;
    }
  }
  w.emit({ e: 'shot', x0: b.x, y0: b.y, x1: x, y1: y });
}

/** Lance-donuts : un tir qui fait mal. */
export function donut(w: World, ch: Character): void {
  ray(w, ch, { angle: ch.aim, dmg: 25, push: 3.2, hole: 13 });
}

/** Pistolet à bouchons : dix petits tirs un peu dispersés. */
export function corks(w: World, ch: Character): void {
  for (let i = 0; i < 10; i++)
    ray(w, ch, { angle: ch.aim + w.rng.range(-0.09, 0.09), dmg: 4, push: 0.9, hole: 3 });
}
