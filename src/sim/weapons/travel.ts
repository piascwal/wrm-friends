/* Les outils pour sortir d'un trou ou rejoindre les autres : chalumeau (creuse en avançant),
   téléporteur, et le drone disco téléguidé (piloté pendant la phase « remote »). */
import { hurt } from '../world/character';
import { charsInCircle, explode } from '../world/explosion';
import { CHAR_R, WIND_PUSH, type Character, type Projectile } from '../world/types';
import type { World } from '../world/world';

export const TORCH_TIME = 60 * 4;
const TORCH_SPEED = 0.9;
const DRONE_SPEED = 2.7;
const DRONE_TURN = 0.07;
const DRONE_LIFE = 60 * 7;

/** Chalumeau : suit le pote, creuse devant lui dans la direction visée et le fait avancer. */
export function startTorch(w: World, ch: Character): void {
  const angle = Math.max(-1, Math.min(1, ch.aim));
  w.addProjectile({
    kind: 'chalumeau',
    x: ch.x,
    y: ch.y,
    angle,
    tx: ch.facing,
    fuse: TORCH_TIME,
    owner: ch.id,
    r: 0,
  });
  w.emit({ e: 'sound', name: 'drill' });
}

function onGround(w: World, ch: Character): boolean {
  for (let dx = -4; dx <= 4; dx += 4)
    for (let dy = 5; dy <= 10; dy++) if (w.terrain.solid(ch.x + dx, ch.y + dy)) return true;
  return false;
}

export function updateTorch(w: World, p: Projectile): void {
  const ch = w.charById(p.owner);
  const off = !ch || !ch.alive || ch.state === 'dead' || ch.state === 'rope' || ch.state === 'jet';
  // sauter coupe le chalumeau
  if (off || --p.fuse <= 0 || ch.vy < -2) {
    p.done = true;
    return;
  }
  ch.facing = p.tx >= 0 ? 1 : -1;
  const dx = Math.cos(p.angle) * ch.facing;
  const dy = Math.sin(p.angle);
  p.x = ch.x + dx * 12;
  p.y = ch.y - 8 + dy * 12;
  ch.act = 'punch_light';
  ch.actT = 4;
  if (p.age % 3 === 1) {
    const x = ch.x + dx * 8;
    const y = ch.y - 6 + dy * 8;
    if (w.terrain.carve(x, y, 13) > 0) w.emit({ e: 'dig', x, y, r: 13 });
  }
  for (const c of charsInCircle(w, p.x, p.y, 8, ch.id))
    if (c.hurt > 30) {
      hurt(c, 8, w.emit);
      c.vx += dx * 2;
      c.vy -= 2;
      c.state = 'air';
      c.knocked = true;
    }
  torchMove(w, ch, p, dx, dy);
}

/** Avance du pote au chalumeau : dans la roche, il suit la direction visée ; à l'air libre, il marche
    (en montant les petites marches) ; dans le vide, il tombe. */
function torchMove(w: World, ch: Character, p: Projectile, dx: number, dy: number): void {
  const t = w.terrain;
  const inRock = ceiling(w, ch) || dy > 0.3;
  if (!inRock && !onGround(w, ch)) {
    ch.state = 'air';
    return;
  }
  const tries = inRock ? [[dx, dy]] : [0, 1, 2, 3].map((up) => [dx, -up / TORCH_SPEED]);
  let moved = false;
  for (const [mx, my] of tries) {
    const nx = ch.x + mx! * TORCH_SPEED;
    const ny = ch.y + my! * TORCH_SPEED;
    if (t.circleFree(nx, ny - 0.5, CHAR_R - 1)) {
      ch.x = nx;
      ch.y = ny;
      moved = true;
      break;
    }
  }
  p.rest = moved ? 0 : p.rest + 1;
  if (p.rest > 40) p.done = true;
  ch.vx = 0;
  ch.vy = 0;
  ch.knocked = false;
  ch.state = 'stand';
}

/** De la roche au-dessus de la tête : on est dans un tunnel. */
function ceiling(w: World, ch: Character): boolean {
  for (let y = 20; y <= 40; y += 2) if (w.terrain.solid(ch.x, ch.y - y)) return true;
  return false;
}

/** Téléporteur : le pote réapparaît au point touché, s'il y a la place. */
export function teleport(w: World, ch: Character, x: number, y: number): boolean {
  if (x < 10 || x > w.terrain.w - 10 || y < -100 || y > w.seaY - 12) return false;
  if (!w.terrain.circleFree(x, y, CHAR_R + 1)) return false;
  w.emit({ e: 'teleport', x0: ch.x, y0: ch.y, x1: x, y1: y });
  ch.x = x;
  ch.y = y;
  ch.vx = ch.vy = 0;
  ch.state = 'air';
  ch.rope = null;
  ch.knocked = false;
  return true;
}

/** Drone disco : vole tout seul et se dirige vers la direction tenue (`ty` : 1 gauche, 2 droite,
    8 haut, 16 bas). Explose contre le décor, un pote, ou quand FEU est pressé. */
export function updateDrone(w: World, p: Projectile): void {
  const hx = (p.ty & 2 ? 1 : 0) - (p.ty & 1 ? 1 : 0);
  const hy = (p.ty & 16 ? 1 : 0) - (p.ty & 8 ? 1 : 0);
  if (hx || hy) {
    let d = Math.atan2(hy, hx) - p.angle;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    p.angle += Math.max(-DRONE_TURN, Math.min(DRONE_TURN, d));
  }
  p.vx = Math.cos(p.angle) * DRONE_SPEED + w.wind * WIND_PUSH * 4;
  p.vy = Math.sin(p.angle) * DRONE_SPEED;
  p.x += p.vx;
  p.y += p.vy;
  const hitChar = charsInCircle(w, p.x, p.y, 6, p.age < 30 ? p.owner : -1).length > 0;
  if (hitChar || !w.terrain.circleFree(p.x, p.y, 5) || p.age > DRONE_LIFE) {
    p.done = true;
    explode(w, p.x, p.y, 54, 54);
  }
}
