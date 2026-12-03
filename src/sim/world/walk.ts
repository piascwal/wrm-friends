/* Déplacements au sol : marcher pixel par pixel en gravissant les petites marches, tomber du bord. */
import type { Terrain } from '../terrain/terrain';
import { CHAR_R, type Character } from './types';

export const WALK_SPEED = 0.75;
const STEP_UP = 6;
const STEP_DOWN = 6;

/** Place pour le haut du corps (on ne s'engage pas dans une fente trop basse). */
function headroom(t: Terrain, x: number, y: number): boolean {
  return !t.solid(x, y - 12) && !t.solid(x, y - 19);
}

/** Un pas d'un pixel ; renvoie false si un mur bloque. */
export function stepWalk(ch: Character, t: Terrain, dir: number): boolean {
  const nx = ch.x + dir;
  for (let up = 0; up <= STEP_UP; up++) {
    const ny = ch.y - up;
    if (!t.circleFree(nx, ny, CHAR_R) || !headroom(t, nx, ny)) continue;
    ch.x = nx;
    ch.y = ny;
    // on colle au sol en descendant les petites pentes
    let down = 0;
    while (down < STEP_DOWN && t.circleFree(ch.x, ch.y + 1, CHAR_R)) {
      ch.y += 1;
      down++;
    }
    if (down >= STEP_DOWN && t.circleFree(ch.x, ch.y + 1, CHAR_R)) {
      ch.state = 'air';
      ch.vx = dir * WALK_SPEED;
      ch.vy = 0;
    }
    return true;
  }
  return false;
}
