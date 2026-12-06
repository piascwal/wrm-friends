import { describe, expect, it } from 'vitest';
import { BTN } from '../src/sim/core/controls';
import { Match } from '../src/sim/match/match';
import { config, cpuTeams } from './helpers';

function start(id: string, seed = 3): Match {
  const m = new Match(config(seed, cpuTeams(2, 2, 0)));
  for (let f = 0; f < 60 && m.phase === 'intro'; f++) m.step(0);
  m.currentTeam.ammo[id] = 2;
  m.round = 20;
  m.order({ t: 'weapon', id });
  return m;
}

const run = (m: Match, frames: number, b = 0): void => {
  for (let f = 0; f < frames; f++) m.step(f === 0 ? b | BTN.fire : b);
};

describe('outils pour se déplacer', () => {
  it('chalumeau : creuse et fait avancer le pote, sans finir le tour', () => {
    const m = start('chalumeau');
    const c = m.current!;
    // vers le bas, en biais : dans la roche
    c.aim = 0.6;
    const x0 = c.x;
    const y0 = c.y;
    const solid0 = m.world.terrain.data.reduce((s, v) => s + v, 0);
    run(m, 60 * 3);
    expect(Math.abs(c.x - x0)).toBeGreaterThan(20);
    expect(c.y).toBeGreaterThan(y0 + 10);
    expect(m.world.terrain.data.reduce((s, v) => s + v, 0)).toBeLessThan(solid0);
    expect(m.phase).toBe('play');
  });

  it('téléporteur : le pote apparaît au point touché, et peut encore tirer', () => {
    const m = start('teleporteur');
    const c = m.current!;
    const foe = m.world.living().find((x) => x.team !== c.team)!;
    m.order({ t: 'target', x: foe.x + 30, y: foe.y - 60 });
    run(m, 2);
    expect(Math.hypot(c.x - (foe.x + 30), c.y - (foe.y - 60))).toBeLessThan(10);
    expect(m.phase).toBe('play');
  });

  it('drone disco : se pilote, puis explose', () => {
    const m = start('drone');
    run(m, 1);
    expect(m.phase).toBe('remote');
    const p = m.world.projs.find((x) => x.kind === 'drone')!;
    const a0 = p.angle;
    for (let f = 0; f < 30; f++) m.step(BTN.up);
    expect(p.angle).not.toBe(a0);
    for (let f = 0; f < 60 * 8 && m.phase === 'remote'; f++) m.step(0);
    expect(m.phase).not.toBe('remote');
  });
});
