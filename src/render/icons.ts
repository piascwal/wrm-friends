/* Les images des armes et des projectiles : objets de décor et animaux de la banque, pose d'un pote,
   ou petit dessin quand rien ne convient (grappin, œuf). */
import type { MatchAssets } from '../assets/match-assets';
import { weaponById } from '../sim/weapons/catalog';
import { crispWhenEnlarged } from './sprite';

export function propImg(a: MatchAssets, id: string, variant = 0): HTMLImageElement | null {
  const f = a.props.get(id);
  return f?.length ? f[variant % f.length]! : null;
}

export function npcImg(a: MatchAssets, id: string, variant = 0): HTMLImageElement | null {
  const f = a.npcs.get(id);
  return f?.length ? f[variant % f.length]! : null;
}

/** Image d'une arme (null : à dessiner). */
export function weaponImg(a: MatchAssets, id: string, charId?: string): HTMLImageElement | null {
  const def = weaponById(id);
  if (!def) return null;
  if (def.icon.kind === 'prop') return propImg(a, def.icon.id);
  if (def.icon.kind === 'npc') return npcImg(a, def.icon.id);
  if (def.icon.kind === 'pose' && charId) return a.chars.get(charId)?.poses.get(def.icon.id)?.img ?? null;
  return null;
}

/** Dessine une image centrée, de largeur `w` (hauteur selon ses proportions). */
export function drawCentered(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  rot = 0,
  flip = false,
): void {
  const h = (w * img.height) / img.width;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  crispWhenEnlarged(g, w / img.width);
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
}

/** Le grappin, dessiné : un crochet. */
export function drawHook(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#cfd6de';
  g.lineWidth = s * 0.16;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, s * 0.45);
  g.lineTo(0, -s * 0.35);
  g.moveTo(0, -s * 0.1);
  g.arc(-s * 0.22, -s * 0.1, s * 0.22, 0, Math.PI * 0.9, true);
  g.moveTo(0, -s * 0.1);
  g.arc(s * 0.22, -s * 0.1, s * 0.22, Math.PI, Math.PI * 0.1, false);
  g.stroke();
  g.strokeStyle = '#a0703a';
  g.beginPath();
  g.moveTo(0, s * 0.45);
  g.quadraticCurveTo(s * 0.3, s * 0.6, s * 0.1, s * 0.8);
  g.stroke();
  g.restore();
}
