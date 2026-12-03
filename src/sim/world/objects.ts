/* Les objets posés sur le terrain : barils explosifs, mines, caisses d'armes et de soin. */
import { explode } from './explosion';
import { stepBody, supported } from './physics';
import { GRAVITY, type Character, type WorldObject } from './types';
import type { World } from './world';

const MINE_RANGE = 26;
const PICK_RANGE = 16;

function moveObject(o: WorldObject, w: World): void {
  if (o.resting) {
    if (supported(o, w.terrain, o.r)) return;
    o.resting = false;
  }
  const x0 = o.x;
  const y0 = o.y;
  const c = stepBody(o, w.terrain, {
    r: o.r,
    gravity: o.chute ? GRAVITY * 0.3 : GRAVITY,
    bounce: 0.3,
    friction: 0.25,
    maxFall: o.chute ? 1.3 : undefined,
    wind: o.chute ? w.wind * 0.02 : 0,
  });
  if (c.hit && c.ny < -0.5) o.chute = false;
  // posé, ou coincé dans un creux sans bouger
  const stuck = c.hit && Math.hypot(o.x - x0, o.y - y0) < 0.2;
  if ((c.hit && c.ny < -0.5 && Math.hypot(o.vx, o.vy) < 0.4) || stuck) {
    o.vx = o.vy = 0;
    o.resting = true;
  }
}

function blowUp(o: WorldObject, w: World): void {
  o.alive = false;
  if (o.kind === 'baril') explode(w, o.x, o.y, 44, 38);
  else if (o.kind === 'mine') explode(w, o.x, o.y, 42, 44);
  else if (o.kind === 'caisse') explode(w, o.x, o.y, 30, 24);
  else w.emit({ e: 'boom', x: o.x, y: o.y, r: 14, carve: false });
}

function mineWatch(o: WorldObject, w: World): void {
  if (o.timer > 0 && !o.triggered) {
    o.timer--;
    return;
  }
  if (!o.triggered) {
    const near = w.chars.some(
      (c) => c.alive && c.state !== 'dead' && Math.hypot(c.x - o.x, c.y - o.y) < MINE_RANGE,
    );
    if (near) {
      o.triggered = true;
      o.timer = 50;
      w.emit({ e: 'sound', name: 'mine' });
    }
    return;
  }
  if (o.timer-- <= 0) blowUp(o, w);
}

/** Trampoline : un pote qui arrive dessus repart très haut. */
function bounceOn(o: WorldObject, w: World): void {
  for (const c of w.chars) {
    if (!c.alive || c.state === 'dead' || c.state === 'rope' || c.state === 'jet') continue;
    const onTop = Math.abs(c.x - o.x) < 13 && c.y > o.y - 16 && c.y < o.y + 2;
    if (!onTop || c.vy < 0 || (c.state === 'stand' && c.moved > 2)) continue;
    c.state = 'air';
    c.knocked = false;
    c.vy = -8.2;
    c.vx *= 1.2;
    c.y = o.y - 14;
    w.emit({ e: 'bounce', x: o.x, y: o.y - 6, v: 6 });
  }
}

function tryPickup(o: WorldObject, w: World, onPickup: (c: Character, o: WorldObject) => void): void {
  for (const c of w.chars) {
    if (!c.alive || c.state === 'dead') continue;
    if (Math.hypot(c.x - o.x, c.y - 4 - o.y) < PICK_RANGE + o.r) {
      o.alive = false;
      onPickup(c, o);
      return;
    }
  }
}

export function updateObjects(w: World, onPickup: (c: Character, o: WorldObject) => void): void {
  for (const o of w.objs) {
    if (!o.alive) continue;
    moveObject(o, w);
    if (o.y > w.seaY + 4) {
      o.alive = false;
      w.emit({ e: 'splash', x: o.x, y: w.seaY, big: false });
      continue;
    }
    if (o.kind === 'trampoline') bounceOn(o, w);
    else if (o.kind === 'mine') mineWatch(o, w);
    else if (o.kind === 'baril' && o.hp <= 0) {
      // petit délai : les barils voisins sautent en chaîne, pas tous dans la même image
      if (!o.triggered) {
        o.triggered = true;
        o.timer = 8;
      } else if (o.timer-- <= 0) blowUp(o, w);
    } else if ((o.kind === 'caisse' || o.kind === 'soin') && o.hp <= 0) blowUp(o, w);
    else if (o.kind === 'caisse' || o.kind === 'soin') tryPickup(o, w, onPickup);
  }
  w.objs = w.objs.filter((o) => o.alive);
}

export const objectsMoving = (w: World): boolean =>
  w.objs.some((o) => !o.resting || (o.kind === 'mine' && o.triggered) || (o.kind === 'baril' && o.triggered));
