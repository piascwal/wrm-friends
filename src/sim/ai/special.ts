/* Les coups que le CPU repère sans simulation : coup au contact, lance-donuts en ligne de mire,
   et de temps en temps une arme du ciel ou le pigeon sur l'ennemi le plus faible. */
import type { Match } from '../match/match';
import { canUse } from '../match/teams';
import type { Character } from '../world/types';
import type { Shot } from './aim';

function lineClear(m: Match, me: Character, e: Character): boolean {
  const x0 = me.x;
  const y0 = me.y - 8;
  const dx = e.x - x0;
  const dy = e.y - 8 - y0;
  const len = Math.hypot(dx, dy);
  for (let t = 10; t < len - 6; t += 2) {
    const x = x0 + (dx / len) * t;
    const y = y0 + (dy / len) * t;
    if (m.world.terrain.solid(x, y)) return false;
    if (m.world.living().some((c) => c.id !== e.id && c.id !== me.id && Math.hypot(c.x - x, c.y - 8 - y) < 8))
      return false;
  }
  return true;
}

export function specialShot(
  m: Match,
  me: Character,
  allies: (t: number) => boolean,
  level: number,
): Shot | null {
  const team = m.currentTeam;
  const enemies = m.world
    .living()
    .filter((c) => !allies(c.team))
    .sort((a, b) => a.hp - b.hp);
  let best: Shot | null = null;
  const consider = (s: Shot) => {
    if (!best || s.score > best.score) best = s;
  };
  for (const e of enemies) {
    const dx = e.x - me.x;
    const dy = e.y - me.y;
    const facing = dx < 0 ? -1 : 1;
    const kill = e.hp <= 30 ? 30 : 0;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 14)
      consider({ weapon: 'uppercut', facing, aim: 0, power: 1, fuse: 3, score: 30 + kill });
    const d = Math.hypot(dx, dy);
    if (d < 650 && canUse(team, 'donuts', m.round) && lineClear(m, me, e)) {
      const aim = Math.atan2(dy, Math.abs(dx));
      if (Math.abs(aim) < 1.5)
        consider({ weapon: 'donuts', facing, aim, power: 1, fuse: 3, score: 36 + kill - d / 60 });
    }
  }
  const weak = enemies[0];
  if (weak && level >= 3 && Math.random() < 0.5) {
    for (const id of ['vache', 'goelands', 'pigeon']) {
      if (!canUse(team, id, m.round)) continue;
      const target = { x: weak.x, y: weak.y - 6 };
      const facing = weak.x < me.x ? -1 : 1;
      consider({
        weapon: id,
        facing,
        aim: -0.9,
        power: 0.55,
        fuse: 3,
        score: id === 'vache' ? 70 : 50,
        target,
      });
      break;
    }
  }
  return best;
}
