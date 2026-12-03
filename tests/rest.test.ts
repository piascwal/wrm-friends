import { describe, expect, it } from 'vitest';
import { Terrain } from '../src/sim/terrain/terrain';
import { charMoving, newCharacter, updateCharacter } from '../src/sim/world/character';

/** Un creux en V aux parois raides (pente `k` : pixels de hauteur par pixel de largeur). */
function vee(k: number, gap: number): Terrain {
  const t = new Terrain(200, 200);
  for (let y = 0; y < 200; y++)
    for (let x = 0; x < 200; x++) {
      const d = Math.abs(x - 100) - gap / 2;
      if (y > 150 || (d > 0 && y > 150 - d * k)) t.set(x, y, 1);
    }
  return t;
}

describe('repos des potes projetés', () => {
  for (const [k, gap] of [
    [1.2, 0],
    [2.5, 0],
    [4, 4],
    [6, 10],
    [3, 13],
  ] as const) {
    it(`creux pente ${k}, fond ${gap} px : le pote finit par s'arrêter`, () => {
      const t = vee(k, gap);
      for (const [x, vx] of [
        [100, 0],
        [92, 2],
        [108, -3],
        [97, 5],
      ] as const) {
        const ch = newCharacter(1, 0, 'lolo', 'LOLO', 100);
        ch.x = x;
        ch.y = 60;
        ch.vx = vx;
        ch.state = 'air';
        ch.knocked = true;
        let f = 0;
        while (f < 60 * 8 && (f < 20 || charMoving(ch))) {
          updateCharacter(ch, t, null, () => {});
          f++;
        }
        expect(charMoving(ch)).toBe(false);
      }
    });
  }
});
