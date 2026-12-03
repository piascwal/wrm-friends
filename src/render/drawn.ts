/* Petits dessins des armes dont l'image n'est pas encore dans la banque. Chaque dessin tient dans un carré
   de côté `s`, centré sur l'origine, l'avant de l'arme vers la droite. */
import { drawHook } from './icons';

type G = CanvasRenderingContext2D;

function poly(g: G, fill: string, pts: number[], s: number): void {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i]! * s;
    const y = pts[i + 1]! * s;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
}

function disc(g: G, fill: string, x: number, y: number, r: number, s: number): void {
  g.fillStyle = fill;
  g.beginPath();
  g.arc(x * s, y * s, r * s, 0, Math.PI * 2);
  g.fill();
}

function rect(g: G, fill: string, x: number, y: number, w: number, h: number, s: number): void {
  g.fillStyle = fill;
  g.fillRect(x * s, y * s, w * s, h * s);
}

export function drawFlame(g: G, s: number, t = 0): void {
  const k = 1 + Math.sin(t * 0.4) * 0.12;
  poly(g, '#ff7a1a', [-0.3, 0.4, 0.3, 0.4, 0.2, -0.1 * k, 0, -0.5 * k, -0.2, -0.1 * k], s);
  poly(g, '#ffd23a', [-0.15, 0.4, 0.15, 0.4, 0.08, 0.05, 0, -0.2 * k, -0.08, 0.05], s);
}

const DRAWERS: Record<string, (g: G, s: number) => void> = {
  'pistolet-bouchon': (g, s) => {
    rect(g, '#5d8fd6', -0.4, -0.18, 0.7, 0.2, s);
    poly(g, '#3d5f99', [-0.35, 0.02, -0.12, 0.02, -0.2, 0.4, -0.42, 0.4], s);
    rect(g, '#c79a5b', 0.3, -0.16, 0.14, 0.16, s);
  },
  'arc-ventouse': (g, s) => {
    g.strokeStyle = '#8a5a2b';
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.arc(-0.2 * s, 0, 0.42 * s, -1.2, 1.2);
    g.stroke();
    g.strokeStyle = '#eee';
    g.lineWidth = s * 0.03;
    g.beginPath();
    g.moveTo(-0.05 * s, -0.39 * s);
    g.lineTo(-0.05 * s, 0.39 * s);
    g.stroke();
    DRAWERS.fleche!(g, s);
  },
  fleche: (g, s) => {
    rect(g, '#d9c38a', -0.42, -0.03, 0.72, 0.06, s);
    poly(g, '#3fae49', [-0.45, -0.1, -0.3, 0, -0.45, 0.1], s);
    disc(g, '#e53935', 0.34, 0, 0.09, s);
  },
  ananas: (g, s) => {
    poly(g, '#3f9a3a', [-0.05, -0.2, -0.22, -0.5, 0, -0.32, 0.2, -0.52, 0.06, -0.2], s);
    g.fillStyle = '#e9b52c';
    g.beginPath();
    g.ellipse(0, 0.12, 0.25 * s, 0.33 * s, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#a8761b';
    g.lineWidth = s * 0.03;
    for (const d of [-0.16, 0, 0.16]) {
      g.beginPath();
      g.moveTo((d - 0.2) * s, -0.1 * s);
      g.lineTo((d + 0.2) * s, 0.4 * s);
      g.moveTo((d + 0.2) * s, -0.1 * s);
      g.lineTo((d - 0.2) * s, 0.4 * s);
      g.stroke();
    }
  },
  tranche: (g, s) => {
    poly(g, '#f3cf4a', [-0.4, 0.2, 0.4, 0.2, 0, -0.35], s);
    poly(g, '#e09a2a', [-0.4, 0.2, 0.4, 0.2, 0.36, 0.3, -0.36, 0.3], s);
  },
  'sauce-piquante': (g, s) => {
    rect(g, '#c62828', -0.16, -0.1, 0.32, 0.5, s);
    rect(g, '#c62828', -0.07, -0.34, 0.14, 0.26, s);
    rect(g, '#f5f0e0', -0.16, 0.05, 0.32, 0.16, s);
    g.save();
    g.translate(0, -0.42 * s);
    drawFlame(g, s * 0.35);
    g.restore();
  },
  taupe: (g, s) => {
    g.fillStyle = '#4a3a30';
    g.beginPath();
    g.ellipse(-0.04 * s, 0.08 * s, 0.36 * s, 0.25 * s, 0, 0, Math.PI * 2);
    g.fill();
    disc(g, '#f19bb0', 0.33, 0.08, 0.08, s);
    poly(g, '#f2c230', [-0.25, -0.12, 0.12, -0.12, 0.06, -0.32, -0.2, -0.32], s);
    disc(g, '#fff6b0', -0.04, -0.24, 0.05, s);
    rect(g, '#9aa3ab', 0.36, 0.05, 0.12, 0.06, s);
  },
  barbecue: (g, s) => {
    g.fillStyle = '#2b2b2b';
    g.beginPath();
    g.arc(0, -0.05 * s, 0.38 * s, 0, Math.PI);
    g.fill();
    rect(g, '#555', -0.4, -0.08, 0.8, 0.05, s);
    for (const x of [-0.25, 0, 0.22]) disc(g, '#ff5a1f', x, -0.14, 0.08, s);
    rect(g, '#2b2b2b', -0.25, 0.25, 0.05, 0.22, s);
    rect(g, '#2b2b2b', 0.2, 0.25, 0.05, 0.22, s);
  },
  poele: (g, s) => {
    disc(g, '#2f3438', -0.12, 0, 0.3, s);
    disc(g, '#4b545b', -0.12, 0, 0.22, s);
    rect(g, '#6b4a2a', 0.16, -0.05, 0.32, 0.1, s);
  },
  cape: (g, s) => {
    poly(g, '#d32f2f', [-0.2, -0.4, 0.2, -0.4, 0.38, 0.42, 0, 0.32, -0.38, 0.42], s);
    poly(g, '#f2c230', [-0.2, -0.4, 0.2, -0.4, 0.14, -0.3, -0.14, -0.3], s);
  },
  'marteau-piqueur': (g, s) => {
    rect(g, '#333', -0.38, -0.42, 0.76, 0.09, s);
    rect(g, '#f2c230', -0.2, -0.34, 0.4, 0.42, s);
    rect(g, '#777', -0.05, 0.08, 0.1, 0.24, s);
    poly(g, '#bbb', [-0.05, 0.32, 0.05, 0.32, 0, 0.46], s);
  },
  chalumeau: (g, s) => {
    rect(g, '#2e6db4', -0.42, -0.2, 0.2, 0.5, s);
    rect(g, '#888', -0.22, -0.04, 0.34, 0.08, s);
    poly(g, '#5ec8ff', [0.12, -0.08, 0.46, 0, 0.12, 0.08], s);
  },
  parapluie: (g, s) => {
    const cols = ['#e53935', '#fbc02d', '#1e88e5', '#43a047'];
    for (let i = 0; i < 4; i++) {
      g.fillStyle = cols[i]!;
      g.beginPath();
      g.moveTo(0, -0.05 * s);
      g.arc(0, -0.05 * s, 0.42 * s, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4);
      g.fill();
    }
    rect(g, '#5a3d22', -0.025, -0.05, 0.05, 0.45, s);
  },
  'ballon-helium': (g, s) => {
    g.fillStyle = '#e53935';
    g.beginPath();
    g.ellipse(0, -0.12 * s, 0.26 * s, 0.32 * s, 0, 0, Math.PI * 2);
    g.fill();
    disc(g, 'rgba(255,255,255,0.5)', -0.08, -0.24, 0.06, s);
    g.strokeStyle = '#ddd';
    g.lineWidth = s * 0.03;
    g.beginPath();
    g.moveTo(0, 0.2 * s);
    g.quadraticCurveTo(0.1 * s, 0.32 * s, 0, 0.46 * s);
    g.stroke();
  },
  meteore: (g, s) => {
    poly(g, '#ff8a1f', [-0.5, -0.45, 0.1, -0.12, -0.1, 0.12], s);
    poly(g, '#ffd23a', [-0.32, -0.3, 0.1, -0.06, -0.04, 0.06], s);
    disc(g, '#5a4a42', 0.12, 0.12, 0.24, s);
    disc(g, '#3a302b', 0.18, 0.18, 0.08, s);
  },
  grappin: (g, s) => drawHook(g, 0, 0, s),
  flamme: (g, s) => drawFlame(g, s),
};

/** Dessine l'arme `id` ; false si aucun dessin n'existe. */
export function drawWeaponArt(
  g: G,
  id: string,
  x: number,
  y: number,
  s: number,
  rot = 0,
  flip = false,
): boolean {
  const f = DRAWERS[id];
  if (!f) return false;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  f(g, s);
  g.restore();
  return true;
}

const urls = new Map<string, string>();

/** Le dessin en image (pour les menus), mis en cache. */
export function weaponArtUrl(id: string): string | null {
  if (!DRAWERS[id]) return null;
  let url = urls.get(id);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    drawWeaponArt(c.getContext('2d')!, id, 32, 32, 56);
    url = c.toDataURL();
    urls.set(id, url);
  }
  return url;
}
