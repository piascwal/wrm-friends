import { describe, expect, it } from 'vitest';
import { config, cpuTeams, playOut } from './helpers';
import { LAYOUTS } from '../src/sim/terrain/layouts';

describe('partie entre CPU', () => {
  for (const { id } of LAYOUTS) {
    it(`se termine sur la forme ${id}`, () => {
      const cfg = config(100 + id.length, cpuTeams(2, 2, 5), {
        layout: id,
        size: 'auto',
        suddenDeath: 6,
        turnTime: 30,
      });
      const m = playOut(cfg, 60 * 60 * 25);
      expect(m.phase).toBe('over');
      expect(m.turns).toBeGreaterThan(2);
    });
  }

  it('quatre équipes dont deux alliées', () => {
    const teams = cpuTeams(4, 2, 3);
    teams[2]!.camp = 0;
    teams[3]!.camp = 1;
    const m = playOut(config(5, teams, { size: 'M', suddenDeath: 5 }), 60 * 60 * 40);
    expect(m.phase).toBe('over');
  });
});
