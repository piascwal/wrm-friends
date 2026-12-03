/* Les potes, objets et projectiles dans le monde : pose selon l'état, arme en main, pierre tombale,
   barils, mines qui clignotent, caisses en parachute, projectiles qui tournent, corde du grappin. */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import { CHAR_H, CHAR_R, type Character, type WorldObject } from '../sim/world/types';
import { TEAM_COLORS } from './look';
import { weaponById } from '../sim/weapons/catalog';
import { drawWeaponArt } from './drawn';
import { drawCentered, drawHook, propImg, weaponImg } from './icons';
import { drawPose } from './sprite';

/** Salto arrière : un tour complet, rapide au milieu, posé à l'arrivée. */
function flipAngle(t: number): number {
  const k = Math.min(1, t / FLIP_FRAMES);
  return -Math.PI * 2 * (k * k * (3 - 2 * k));
}

const FLIP_FRAMES = 42;

function poseOf(c: Character, m: Match): { pose: string; rot: number } {
  if (m.phase === 'over' && m.teams[c.team]!.cfg.camp === m.winner) return { pose: 'win', rot: 0 };
  if (c.state === 'air' && c.knocked)
    return { pose: 'fall', rot: Math.atan2(c.vy, Math.abs(c.vx) + 0.1) * 0.6 };
  if (c.state === 'rope' && c.rope)
    return { pose: 'jump', rot: Math.atan2(c.rope.ax - c.x, c.y - c.rope.ay) * c.facing };
  if (c.state === 'air' && c.flip > 0) return { pose: 'jump', rot: flipAngle(c.flip) };
  if (c.state === 'air' || c.state === 'jet') return { pose: 'jump', rot: 0 };
  if (c.actT > 0 && c.act) return { pose: c.act, rot: 0 };
  if (c.hurt < 40) return { pose: 'hit', rot: 0 };
  if (c.id === m.charId && m.charging) return { pose: 'crouch', rot: 0 };
  if (c.moved < 4) return { pose: Math.floor(c.walkPhase / 5) % 2 ? 'walk2' : 'walk1', rot: 0 };
  return { pose: 'idle', rot: 0 };
}

function gravestone(g: CanvasRenderingContext2D, c: Character): void {
  const x = c.x;
  const y = c.y + CHAR_R;
  g.fillStyle = '#9aa0a6';
  g.strokeStyle = '#3c4046';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x - 6, y);
  g.lineTo(x - 6, y - 11);
  g.arc(x, y - 11, 6, Math.PI, 0);
  g.lineTo(x + 6, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = TEAM_COLORS[c.team] ?? '#fff';
  g.fillRect(x - 1, y - 15, 2, 9);
  g.fillRect(x - 3.5, y - 12.5, 7, 2);
}

/** Les potes et leur arme en main. */
export function drawChars(g: CanvasRenderingContext2D, m: Match, a: MatchAssets): void {
  for (const c of m.world.chars) {
    if (!c.alive) continue;
    if (c.state === 'dead') {
      if (!m.world.projs.some((p) => p.kind === 'plongeon' && p.owner === c.id)) gravestone(g, c);
      continue;
    }
    if (c.gear) gear(g, c);
    const ch = a.chars.get(c.charId);
    const { pose, rot } = poseOf(c, m);
    if (!ch || !drawPose(g, ch, pose, c.x, c.y + CHAR_R, c.facing, CHAR_H, { rot })) {
      g.fillStyle = TEAM_COLORS[c.team]!;
      g.fillRect(c.x - 5, c.y + CHAR_R - CHAR_H, 10, CHAR_H);
    }
    if (c.state === 'jet') jetFlame(g, c, m.world.frame);
    if (c.id === m.charId && m.controllable && m.phase === 'play' && pose !== 'crouch')
      heldWeapon(g, c, m, a);
  }
}

/** Parapluie ouvert pendant la chute, ballon d'hélium tout le tour. */
function gear(g: CanvasRenderingContext2D, c: Character): void {
  if (c.gear === 'helium') {
    drawWeaponArt(g, 'ballon-helium', c.x - c.facing * 6, c.y - 36, 16);
    return;
  }
  if (c.state === 'air' && c.vy > 0.3 && !c.knocked) drawWeaponArt(g, 'parapluie', c.x, c.y - 30, 28);
}

function jetFlame(g: CanvasRenderingContext2D, c: Character, f: number): void {
  const len = 6 + (f % 4) * 2;
  g.fillStyle = 'rgba(255,180,60,0.9)';
  g.beginPath();
  g.moveTo(c.x - c.facing * 5 - 3, c.y - 4);
  g.lineTo(c.x - c.facing * 5 + 3, c.y - 4);
  g.lineTo(c.x - c.facing * 5, c.y - 4 + len);
  g.fill();
}

function heldWeapon(g: CanvasRenderingContext2D, c: Character, m: Match, a: MatchAssets): void {
  const img = weaponImg(a, m.weapon, c.charId);
  const x = c.x + c.facing * 5;
  const y = c.y - 10;
  if (m.weapon === 'grappin') return drawHook(g, x + c.facing * 4, y, 9);
  if (m.weapon === 'uppercut' || m.weapon === 'pichenette') return;
  const rot = c.facing > 0 ? c.aim : -c.aim;
  const hx = x + Math.cos(c.aim) * c.facing * 4;
  const hy = y + Math.sin(c.aim) * 4;
  if (img) drawCentered(g, img, hx, hy, 13, rot, c.facing < 0);
  else {
    const art = weaponById(m.weapon)?.icon.draw;
    if (art) drawWeaponArt(g, art, hx, hy, 12, c.facing > 0 ? rot : -rot, c.facing < 0);
  }
}

export function drawRopes(g: CanvasRenderingContext2D, m: Match): void {
  for (const c of m.world.chars) {
    if (!c.rope || c.state !== 'rope') continue;
    g.strokeStyle = '#6b4a2a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(c.x, c.y - 10);
    g.lineTo(c.rope.ax, c.rope.ay);
    g.stroke();
    g.fillStyle = '#cfd6de';
    g.fillRect(c.rope.ax - 1.5, c.rope.ay - 1.5, 3, 3);
  }
}

function drawObject(g: CanvasRenderingContext2D, o: WorldObject, a: MatchAssets, f: number): void {
  if (o.kind === 'baril') {
    const img = propImg(a, 'baril');
    if (img) drawCentered(g, img, o.x, o.y - 2, 18);
  } else if (o.kind === 'mine') {
    const img = propImg(a, 'caisson');
    if (img) drawCentered(g, img, o.x, o.y - 1, 12);
    const on = o.triggered ? f % 8 < 4 : o.timer > 0 ? false : f % 60 < 8;
    g.fillStyle = on ? '#ff2a2a' : '#5a0f0f';
    g.beginPath();
    g.arc(o.x, o.y - 8, 1.6, 0, Math.PI * 2);
    g.fill();
  } else {
    if (o.chute) parachute(g, o.x, o.y - 10);
    const img = propImg(a, 'caisse');
    if (img) drawCentered(g, img, o.x, o.y - 1, 16);
    if (o.kind === 'soin') {
      g.fillStyle = '#fff';
      g.fillRect(o.x - 5, o.y - 3, 10, 4);
      g.fillRect(o.x - 2, o.y - 6, 4, 10);
      g.fillStyle = '#e53935';
      g.fillRect(o.x - 4, o.y - 2, 8, 2);
      g.fillRect(o.x - 1, o.y - 5, 2, 8);
    }
  }
}

function parachute(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.fillStyle = '#f4f1e8';
  g.strokeStyle = '#c0392b';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(x, y - 10, 13, Math.PI, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  for (const dx of [-13, -5, 5, 13]) {
    g.moveTo(x + dx, y - 10);
    g.lineTo(x, y + 4);
  }
  g.stroke();
}

export function drawObjects(g: CanvasRenderingContext2D, m: Match, a: MatchAssets): void {
  for (const o of m.world.objs) if (o.alive) drawObject(g, o, a, m.world.frame);
}
