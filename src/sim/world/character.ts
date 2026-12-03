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
    flip: 0,
    still: 0,
    gear: '',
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
    ch.vx = -ch.facing * 1.25;
    ch.vy = -6.1;
    ch.y -= 1;
    ch.flip = 1;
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

/** Coincé dans un creux ou sur une pente raide : au bout d'un moment, on le pose là où il est. */
const STILL_MAX = 18;

function trackStill(ch: Character, x0: number, y0: number): boolean {
  const moved = Math.hypot(ch.x - x0, ch.y - y0);
  ch.still += moved < 0.35 ? 1 : 0.05;
  return ch.still > STILL_MAX;
}

function rest(ch: Character): void {
  ch.state = 'stand';
  ch.knocked = false;
  ch.flip = 0;
  ch.still = 0;
  ch.vx = 0;
  ch.vy = 0;
}

function airStep(ch: Character, t: Terrain, sink: EventSink): void {
  const x0 = ch.x;
  const y0 = ch.y;
  const c = stepBody(ch, t, {
    r: CHAR_R,
    gravity: ch.gear === 'helium' ? GRAVITY * 0.4 : GRAVITY,
    maxFall: ch.gear === 'parapluie' && !ch.knocked ? 1.1 : undefined,
    bounce: ch.knocked ? 0.35 : 0.05,
    friction: ch.knocked ? 0.12 : 0.4,
  });
  if (ch.flip > 0 && ch.flip < 120) ch.flip++;
  if (!c.hit) {
    ch.still = 0;
    return;
  }
  const floor = c.ny < -0.55;
  if (floor && c.speed > FALL_SAFE) hurt(ch, Math.round((c.speed - FALL_SAFE) * 6), sink);
  if (c.speed > 2.5) sink({ e: 'bounce', x: ch.x, y: ch.y + CHAR_R, v: c.speed });
  if (floor && (!ch.knocked || Math.hypot(ch.vx, ch.vy) < 1.1)) rest(ch);
  else if (trackStill(ch, x0, y0)) rest(ch);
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
      else if (ch.still <= STILL_MAX) {
        const x0 = ch.x;
        const y0 = ch.y;
        const c = stepBody(ch, t, { r: CHAR_R, gravity: GRAVITY, bounce: 0.2, friction: 0.3 });
        if (c.hit && trackStill(ch, x0, y0)) ch.vx = ch.vy = 0;
        else if (!c.hit) ch.still = 0;
        return;
      } else return;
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
  ch.state === 'dead'
    ? ch.still <= STILL_MAX && Math.hypot(ch.vx, ch.vy) > 0.05
    : ch.state === 'air' || ch.state === 'rope' || ch.state === 'jet' || Math.hypot(ch.vx, ch.vy) > 0.05;
