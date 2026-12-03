import { describe, expect, it } from 'vitest';
import { BTN } from '../src/sim/core/controls';
import { Match } from '../src/sim/match/match';
import { WEAPONS } from '../src/sim/weapons/catalog';
import { config, cpuTeams } from './helpers';

/** Un tour avec l'arme `id` : on vise l'adversaire le plus proche, on tire, et le tour doit finir. */
function playWeapon(id: string, seed: number): { m: Match; frames: number; turn: number } {
  const cfg = config(seed, cpuTeams(2, 2, 0));
  const m = new Match(cfg);
  for (let f = 0; f < 60 && m.phase === 'intro'; f++) m.step(0);
  const team = m.currentTeam;
  team.ammo[id] = 3;
  m.round = 20;
  m.order({ t: 'weapon', id });
  const c = m.current!;
  const foe = m.world.living().find((x) => x.team !== c.team)!;
  m.order({ t: 'target', x: foe.x, y: foe.y - 30 });
  c.facing = foe.x >= c.x ? 1 : -1;
  // les outils qui ne finissent pas le tour attendent la fin du chrono
  m.timer = 60 * 12;
  const turn = m.turns;
  let frames = 0;
  for (; frames < 60 * 40 && m.turns === turn && m.phase !== 'over'; frames++) {
    // FEU maintenu une demi-seconde, puis relâché ; on retire pendant le tour (armes à plusieurs coups)
    const t = frames % 90;
    m.step(t < 30 ? BTN.fire : 0);
  }
  return { m, frames, turn };
}

describe('chaque arme', () => {
  for (const w of WEAPONS) {
    it(`${w.name} : utilisable et le tour se termine`, () => {
      for (const seed of [3, 11]) {
        const { m, frames, turn } = playWeapon(w.id, seed);
        expect(m.turns !== turn || m.phase === 'over', `${w.id} bloqué (${m.phase})`).toBe(true);
        expect(frames).toBeLessThan(60 * 40);
        for (const c of m.world.chars) expect(Number.isFinite(c.x + c.y + c.hp)).toBe(true);
      }
    });
  }
});
