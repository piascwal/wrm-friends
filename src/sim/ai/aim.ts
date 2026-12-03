/* Le CPU essaie des tirs dans sa tête : il simule la trajectoire de la pile et du bidon pour une
   série d'angles et de puissances, et note chaque point d'explosion (dégâts aux ennemis, aux alliés). */
import { GRAVITY, WIND_PUSH, type Character } from '../world/types';
import { stepBody } from '../world/physics';
import { MAX_SPEED } from '../weapons/fire';
import type { World } from '../world/world';

export interface Shot {
  weapon: string;
  facing: 1 | -1;
  aim: number;
  power: number;
  fuse: number;
  score: number;
  target?: { x: number; y: number };
}

/** Où le projectile explose (ou null s'il sort de la carte). */
export function simulate(
  w: World,
  me: Character,
  weapon: string,
  facing: number,
  aim: number,
  power: number,
): { x: number; y: number } | null {
  const dx = Math.cos(aim) * facing;
  const dy = Math.sin(aim);
  const speed = 1.5 + MAX_SPEED * power;
  const b = { x: me.x + dx * 10, y: me.y - 8 + dy * 10, vx: dx * speed, vy: dy * speed };
  const grenade = weapon === 'bidon';
  const enemies = w.living().filter((c) => c.id !== me.id);
  for (let t = 0; t < 400; t++) {
    const c = stepBody(b, w.terrain, {
      r: 3,
      gravity: GRAVITY,
      bounce: grenade ? 0.45 : 0,
      friction: grenade ? 0.12 : 0,
      wind: w.wind * WIND_PUSH * (grenade ? 0.6 : 1),
    });
    if (b.y > w.seaY || b.x < -300 || b.x > w.terrain.w + 300) return null;
    if (grenade) {
      if (t >= 180) return { x: b.x, y: b.y };
      continue;
    }
    if (c.hit) return { x: b.x, y: b.y };
    if (t > 8 && enemies.some((e) => Math.hypot(e.x - b.x, e.y - 8 - b.y) < 13)) return { x: b.x, y: b.y };
  }
  return null;
}

/** Note d'une explosion en (x, y) pour l'équipe `team`. */
export function scoreBlast(
  w: World,
  me: Character,
  x: number,
  y: number,
  r: number,
  dmg: number,
  allies: (t: number) => boolean,
): number {
  let s = 0;
  for (const c of w.living()) {
    const d = Math.hypot(c.x - x, c.y - 8 - y);
    if (d >= r + 10) continue;
    const hit = dmg * (0.35 + 0.65 * (1 - d / (r + 10)));
    const kill = hit >= c.hp ? 40 : 0;
    if (c.id === me.id) s -= (hit + kill) * 2.5;
    else if (allies(c.team)) s -= (hit + kill) * 1.4;
    else s += hit + kill;
  }
  return s;
}

/** Le meilleur tir de pile ou de bidon trouvé. */
export function bestBallistic(
  w: World,
  me: Character,
  allies: (t: number) => boolean,
  weapons: string[],
): Shot | null {
  let best: Shot | null = null;
  for (const weapon of weapons) {
    for (const facing of [1, -1] as const) {
      for (let aim = -1.45; aim <= 1.1; aim += 0.1) {
        for (let power = 0.3; power <= 1.001; power += 0.1) {
          const p = simulate(w, me, weapon, facing, aim, power);
          if (!p) continue;
          const score = scoreBlast(w, me, p.x, p.y, 46, 47, allies) * (weapon === 'bidon' ? 0.8 : 1);
          if (!best || score > best.score) best = { weapon, facing, aim, power, fuse: 3, score };
        }
      }
    }
  }
  return best;
}

/** Une fois l'angle réellement atteint, la puissance qui marche le mieux pour cet angle-là. */
export function refinePower(w: World, me: Character, s: Shot, allies: (t: number) => boolean): void {
  if (s.weapon !== 'pile' && s.weapon !== 'bidon') return;
  let best = -Infinity;
  for (let power = 0.15; power <= 1.001; power += 0.02) {
    const p = simulate(w, me, s.weapon, me.facing, me.aim, power);
    if (!p) continue;
    const score = scoreBlast(w, me, p.x, p.y, 46, 47, allies);
    if (score > best) {
      best = score;
      s.power = power;
    }
  }
}
