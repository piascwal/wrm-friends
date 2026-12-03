import { describe, expect, it } from 'vitest';
import { MAP_SIZES, WATER_DEPTH, generateTerrain } from '../src/sim/terrain/generate';
import { LAYOUTS } from '../src/sim/terrain/layouts';
import { surfaceSpots } from '../src/sim/terrain/spots';

describe('terrain', () => {
  for (const { id } of LAYOUTS) {
    it(`forme ${id} : ni vide ni plein, assez de places`, () => {
      for (const seed of [1, 42, 9999]) {
        const size = MAP_SIZES.M;
        const t = generateTerrain({ seed, layout: id, size });
        const filled = t.data.reduce((s, v) => s + v, 0) / t.data.length;
        expect(filled).toBeGreaterThan(0.12);
        expect(filled).toBeLessThan(0.75);
        const spots = surfaceSpots(t, size.h - WATER_DEPTH);
        expect(spots.length).toBeGreaterThan(80);
      }
    });
  }

  it('même graine, même terrain', () => {
    const a = generateTerrain({ seed: 7, layout: 'iles', size: MAP_SIZES.S });
    const b = generateTerrain({ seed: 7, layout: 'iles', size: MAP_SIZES.S });
    expect(a.data).toEqual(b.data);
  });

  it('une explosion creuse un cratère', () => {
    const t = generateTerrain({ seed: 3, layout: 'continent', size: MAP_SIZES.S });
    const before = t.data.reduce((s, v) => s + v, 0);
    t.carve(900, 700, 40);
    expect(t.data.reduce((s, v) => s + v, 0)).toBeLessThan(before);
    expect(t.solid(900, 700)).toBe(false);
  });
});
