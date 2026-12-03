/* Un personnage à chaque image : au sol (marche, visée, sauts), en l'air (chute, rebonds après un coup),
   et les dégâts de chute. La corde et le réacteur sont dans leurs propres modules. */
import { BTN, has, type Buttons } from '../core/controls';
import type { EventSink } from '../match/events';
import type { Terrain } from '../terrain/terrain';
import { stepBody, supported } from './physics';
import { CHAR_R, GRAVITY, type Character } from './types';
import { WALK_SPEED, stepWalk } from './walk';

const AIM_SPEED = 0.022;
export const AIM_MIN = -Math.PI / 2 + 0.02;
export const AIM_MAX = Math.PI / 2 - 0.02;
/** vitesse d'impact au-delà de laquelle la chute fait mal */
const FALL_SAFE = 7.2;

export interface CharInput {
  held: Buttons;
  pressed: Buttons;
}

export const NO_INPUT: CharInput = { held: 0, pressed: 0 };

export function newCharacter(id: number, team: number, charId: string, name: string, hp: number): Character {
  return {
    id,
    team,
    charId,
    name,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    aim: -0.35,
    hp,
    state: 'stand',
    alive: true,
    drowned: false,
    knocked: false,
    walkPhase: 0,
    moved: 99,
    hurt: 999,
    act: '',
    actT: 0,
    rope: null,
    fuel: 0,
    pending: 0,
  };
}

function groundControl(ch: Character, t: Terrain, inp: CharInput, sink: EventSink): void {
  const dir = has(inp.held, BTN.left) ? -1 : has(inp.held, BTN.right) ? 1 : 0;
  if (dir) {
    if (ch.facing !== dir) ch.facing = dir as 1 | -1;
    ch.moved = 0;
    ch.walkPhase += WALK_SPEED;
    // une marche tous les 1/WALK_SPEED images, pixel par pixel
    const before = Math.floor(ch.walkPhase - WALK_SPEED);
    const steps = Math.floor(ch.walkPhase) - before;
    for (let i = 0; i < steps && ch.state === 'stand'; i++) if (!stepWalk(ch, t, dir)) break;
  }
  if (has(inp.held, BTN.up)) ch.aim = Math.max(AIM_MIN, ch.aim - AIM_SPEED);
  if (has(inp.held, BTN.down)) ch.aim = Math.min(AIM_MAX, ch.aim + AIM_SPEED);
  if (ch.state !== 'stand') return;
  if (has(inp.pressed, BTN.jump)) {
    ch.state = 'air';
    ch.vx = ch.facing * 2.1;
    ch.vy = -3.7;
    ch.y -= 1;
    sink({ e: 'jump', id: ch.id });
  } else if (has(inp.pressed, BTN.back)) {
    ch.state = 'air';
    ch.vx = -ch.facing * 0.9;
    ch.vy = -5.4;
    ch.y -= 1;
    sink({ e: 'jump', id: ch.id });
  }
}

/** Dégâts infligés à un personnage (la partie décide si le tour s'arrête). */
export function hurt(ch: Character, n: number, sink: EventSink): void {
  if (!ch.alive || n <= 0) return;
  ch.hp = Math.max(0, ch.hp - n);
  ch.pending += n;
  ch.hurt = 0;
  sink({ e: 'hurt', id: ch.id, n, x: ch.x, y: ch.y - 20 });
}

function airStep(ch: Character, t: Terrain, sink: EventSink): void {
  const c = stepBody(ch, t, {
    r: CHAR_R,
    gravity: GRAVITY,
    bounce: ch.knocked ? 0.35 : 0.05,
    friction: ch.knocked ? 0.12 : 0.4,
  });
  if (!c.hit) return;
  const floor = c.ny < -0.55;
  if (floor && c.speed > FALL_SAFE) hurt(ch, Math.round((c.speed - FALL_SAFE) * 6), sink);
  if (c.speed > 2.5) sink({ e: 'bounce', x: ch.x, y: ch.y + CHAR_R, v: c.speed });
  if (floor && (!ch.knocked || Math.hypot(ch.vx, ch.vy) < 1.1)) {
    ch.state = 'stand';
    ch.knocked = false;
    ch.vx = 0;
    ch.vy = 0;
  }
}

/** Une image de la vie d'un personnage ; `inp` n'est donné qu'à celui qui joue. */
export function updateCharacter(ch: Character, t: Terrain, inp: CharInput | null, sink: EventSink): void {
  ch.hurt++;
  ch.moved++;
  if (ch.actT > 0) ch.actT--;
  if (ch.state === 'rope' || ch.state === 'jet') return;
  if (ch.state === 'stand' || ch.state === 'dead') {
    if (!supported(ch, t, CHAR_R)) {
      if (ch.state === 'stand') ch.state = 'air';
      else {
        stepBody(ch, t, { r: CHAR_R, gravity: GRAVITY, bounce: 0.2, friction: 0.3 });
        return;
      }
    } else if (ch.state === 'dead') {
      ch.vx = ch.vy = 0;
      return;
    }
  }
  if (ch.state === 'stand' && inp && !ch.knocked) groundControl(ch, t, inp, sink);
  if (ch.state === 'air') {
    airStep(ch, t, sink);
    if (inp && has(inp.held, BTN.up)) ch.aim = Math.max(AIM_MIN, ch.aim - AIM_SPEED);
    if (inp && has(inp.held, BTN.down)) ch.aim = Math.min(AIM_MAX, ch.aim + AIM_SPEED);
  }
}

/** Le personnage bouge-t-il encore (pour savoir si le tour peut passer) ? */
export const charMoving = (ch: Character): boolean =>
  ch.state === 'air' || ch.state === 'rope' || ch.state === 'jet' || Math.hypot(ch.vx, ch.vy) > 0.05;
