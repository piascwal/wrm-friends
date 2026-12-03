/* Les outils de déplacement : le grappin (balancier au bout d'une corde) et le réacteur dorsal. */
import { BTN, has } from '../core/controls';
import type { CharInput } from '../world/character';
import { stepBody } from '../world/physics';
import { CHAR_R, GRAVITY, type Character } from '../world/types';
import type { World } from '../world/world';

export const ROPE_MAX = 320;
export const JET_FUEL = 60 * 6;

/** Direction de visée d'un personnage (vecteur unitaire). */
export const aimDir = (ch: Character): { x: number; y: number } => ({
  x: Math.cos(ch.aim) * ch.facing,
  y: Math.sin(ch.aim),
});

/** Lance la corde dans la direction donnée ; renvoie le point d'accroche, ou null. */
export function fireRope(w: World, ch: Character, dx: number, dy: number): { x: number; y: number } | null {
  const ox = ch.x;
  const oy = ch.y - 10;
  const hit = w.terrain.raycast(ox + dx * 8, oy + dy * 8, dx, dy, ROPE_MAX);
  if (!hit) return null;
  ch.rope = { ax: hit.x, ay: hit.y, len: Math.max(14, Math.hypot(hit.x - ox, hit.y - oy)) };
  ch.state = 'rope';
  ch.knocked = false;
  return hit;
}

export function releaseRope(ch: Character): void {
  ch.rope = null;
  ch.state = 'air';
}

export function updateRope(w: World, ch: Character, inp: CharInput | null): void {
  const r = ch.rope;
  if (!r) return releaseRope(ch);
  if (!w.terrain.solid(r.ax, r.ay) && w.terrain.normal(r.ax, r.ay, 3) === null) return releaseRope(ch);
  const ux0 = ch.x - r.ax;
  const uy0 = ch.y - 10 - r.ay;
  const d0 = Math.max(0.001, Math.hypot(ux0, uy0));
  if (inp) {
    // balancier : poussée perpendiculaire à la corde
    const tx = -uy0 / d0;
    const ty = ux0 / d0;
    const side = has(inp.held, BTN.left) ? -1 : has(inp.held, BTN.right) ? 1 : 0;
    if (side) {
      const s = tx * side > 0 ? 1 : -1;
      ch.vx += tx * s * 0.11;
      ch.vy += ty * s * 0.11;
      ch.facing = side as 1 | -1;
    }
    if (has(inp.held, BTN.up)) r.len = Math.max(14, r.len - 2.2);
    if (has(inp.held, BTN.down)) r.len = Math.min(ROPE_MAX, r.len + 2.2);
    if (has(inp.pressed, BTN.jump) || has(inp.pressed, BTN.back)) return releaseRope(ch);
  }
  stepBody(ch, w.terrain, { r: CHAR_R, gravity: GRAVITY, bounce: 0.25, friction: 0.02 });
  ch.vx *= 0.998;
  // contrainte : la corde ne s'allonge pas
  const ux = ch.x - r.ax;
  const uy = ch.y - 10 - r.ay;
  const d = Math.hypot(ux, uy);
  if (d > r.len) {
    const nx = ux / d;
    const ny = uy / d;
    const px = r.ax + nx * r.len;
    const py = r.ay + ny * r.len + 10;
    if (w.terrain.circleFree(px, py, CHAR_R)) {
      ch.x = px;
      ch.y = py;
    }
    const vr = ch.vx * nx + ch.vy * ny;
    if (vr > 0) {
      ch.vx -= vr * nx;
      ch.vy -= vr * ny;
    }
  }
}

export function startJet(ch: Character): void {
  ch.state = 'jet';
  ch.fuel = JET_FUEL;
  ch.knocked = false;
  ch.vy -= 1.2;
  ch.y -= 2;
}

export function updateJet(w: World, ch: Character, inp: CharInput | null): void {
  let thrust = false;
  if (inp && ch.fuel > 0) {
    if (has(inp.held, BTN.up)) {
      ch.vy -= GRAVITY + 0.2;
      ch.fuel--;
      thrust = true;
    }
    const side = has(inp.held, BTN.left) ? -1 : has(inp.held, BTN.right) ? 1 : 0;
    if (side) {
      ch.vx += side * 0.12;
      ch.facing = side as 1 | -1;
      ch.fuel -= 0.5;
      thrust = true;
    }
  }
  ch.vx = Math.max(-3.5, Math.min(3.5, ch.vx * 0.985));
  ch.vy = Math.max(-3.5, ch.vy);
  const c = stepBody(ch, w.terrain, { r: CHAR_R, gravity: GRAVITY, bounce: 0.1, friction: 0.3 });
  const stop = inp && (has(inp.pressed, BTN.jump) || has(inp.pressed, BTN.back));
  if (stop) ch.state = 'air';
  else if (c.hit && c.ny < -0.6 && !thrust && Math.hypot(ch.vx, ch.vy) < 1.2) {
    ch.state = 'stand';
    ch.vx = ch.vy = 0;
    ch.fuel = 0;
  }
}
