/* Dans le monde, par-dessus les potes : étiquettes (nom et points de vie aux couleurs de l'équipe),
   flèche sur celui qui joue, viseur, jauge de puissance, cible choisie, aperçu de la planche. */
import type { Match } from '../sim/match/match';
import { weaponById } from '../sim/weapons/catalog';
import { BEAM_HALF } from '../sim/weapons/fire';
import { CHAR_H, CHAR_R } from '../sim/world/types';
import { TEAM_COLORS, TEAM_DARK } from './look';
import { drawBeam } from './terrain-view';

function label(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  dark: string,
  size: number,
): void {
  g.font = `${size}px "Pixelify Sans", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width + 6;
  g.fillStyle = 'rgba(10,10,20,0.55)';
  g.fillRect(x - w / 2, y - size * 0.62, w, size * 1.24);
  g.lineWidth = 2;
  g.strokeStyle = dark;
  g.strokeText(text, x, y);
  g.fillStyle = color;
  g.fillText(text, x, y);
}

export function drawLabels(g: CanvasRenderingContext2D, m: Match, zoom: number): void {
  const size = Math.max(6, Math.min(10, 11 / zoom + 3.5));
  for (const c of m.world.chars) {
    if (!c.alive || c.state === 'dead') continue;
    const color = TEAM_COLORS[c.team]!;
    const dark = TEAM_DARK[c.team]!;
    const top = c.y + CHAR_R - CHAR_H - 4;
    label(g, c.x, top - size * 0.7, String(c.hp), color, dark, size);
    label(g, c.x, top - size * 2.1, c.name, color, dark, size);
  }
}

function arrow(g: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  g.fillStyle = color;
  g.strokeStyle = '#111';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(x - 6, y - 8);
  g.lineTo(x + 6, y - 8);
  g.lineTo(x, y);
  g.closePath();
  g.fill();
  g.stroke();
}

function crosshair(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.strokeStyle = '#ff2d2d';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y, 4.5, 0, Math.PI * 2);
  g.moveTo(x - 8, y);
  g.lineTo(x - 3, y);
  g.moveTo(x + 3, y);
  g.lineTo(x + 8, y);
  g.moveTo(x, y - 8);
  g.lineTo(x, y - 3);
  g.moveTo(x, y + 3);
  g.lineTo(x, y + 8);
  g.stroke();
}

/** Jauge de puissance : des pastilles de plus en plus grosses, du jaune au rouge. */
function powerGauge(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  power: number,
): void {
  const n = Math.round(power * 16);
  for (let i = 0; i < n; i++) {
    const t = i / 16;
    g.fillStyle = `rgb(255,${Math.round(230 - t * 200)},${Math.round(60 - t * 60)})`;
    g.beginPath();
    g.arc(x + dx * (10 + i * 3), y + dy * (10 + i * 3), 1.5 + t * 3, 0, Math.PI * 2);
    g.fill();
  }
}

function targetMark(g: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  g.strokeStyle = '#ffde3a';
  g.lineWidth = 2;
  const r = 8 + Math.sin(t * 6) * 1.5;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.moveTo(x - r - 4, y);
  g.lineTo(x + r + 4, y);
  g.moveTo(x, y - r - 4);
  g.lineTo(x, y + r + 4);
  g.stroke();
}

export function drawAim(g: CanvasRenderingContext2D, m: Match, t: number): void {
  const c = m.current;
  if (!c || !c.alive || c.state === 'dead') return;
  const top = c.y + CHAR_R - CHAR_H - 28;
  if (m.phase === 'intro' || (m.phase === 'play' && c.moved > 60 && !m.charging))
    arrow(g, c.x, top - 4 + Math.sin(t * 6) * 3, TEAM_COLORS[c.team]!);
  if (m.phase !== 'play' || !m.controllable) return;
  const def = weaponById(m.weapon);
  if (!def) return;
  const dx = Math.cos(c.aim) * c.facing;
  const dy = Math.sin(c.aim);
  const bx = c.x;
  const by = c.y - 8;
  if (def.aim) crosshair(g, bx + dx * 40, by + dy * 40);
  if (m.charging) powerGauge(g, bx, by, dx, dy, m.power);
  if (m.target) targetMark(g, m.target.x, m.target.y, t);
  if (def.id === 'planche' && m.target) {
    g.globalAlpha = 0.6;
    drawBeam(g, m.target.x, m.target.y, c.aim * 0.9, BEAM_HALF);
    g.globalAlpha = 1;
  }
}
