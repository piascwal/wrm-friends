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

function ring(g: G, color: string, x: number, y: number, r: number, w: number, s: number): void {
  g.strokeStyle = color;
  g.lineWidth = w * s;
  g.beginPath();
  g.arc(x * s, y * s, r * s, 0, Math.PI * 2);
  g.stroke();
}

const DRAWERS: Record<string, (g: G, s: number) => void> = {
  bulle: (g, s) => {
    disc(g, 'rgba(170,230,255,0.35)', 0, 0, 0.42, s);
    ring(g, 'rgba(220,245,255,0.9)', 0, 0, 0.42, 0.05, s);
    disc(g, 'rgba(255,255,255,0.85)', -0.16, -0.18, 0.08, s);
  },
  lasso: (g, s) => {
    g.save();
    g.scale(1, 0.55);
    ring(g, '#c08a4a', 0.08, -0.2, 0.3, 0.08, s);
    g.restore();
    g.strokeStyle = '#c08a4a';
    g.lineWidth = 0.08 * s;
    g.beginPath();
    g.moveTo(-0.2 * s, -0.05 * s);
    g.quadraticCurveTo(-0.45 * s, 0.25 * s, -0.2 * s, 0.42 * s);
    g.stroke();
  },
  boomerang: (g, s) => {
    poly(g, '#c9772e', [-0.45, 0.2, -0.05, -0.38, 0.45, 0.2, 0.32, 0.3, -0.05, -0.12, -0.32, 0.3], s);
    poly(g, '#f2c230', [-0.3, 0.12, -0.05, -0.24, 0.3, 0.12, 0.26, 0.16, -0.05, -0.16, -0.26, 0.16], s);
  },
  'feu-artifice': (g, s) => {
    rect(g, '#d32f2f', -0.12, -0.2, 0.24, 0.45, s);
    rect(g, '#fbc02d', -0.12, -0.05, 0.24, 0.08, s);
    poly(g, '#1e88e5', [-0.16, -0.2, 0.16, -0.2, 0, -0.45], s);
    rect(g, '#8a5a2b', -0.02, 0.25, 0.04, 0.22, s);
  },
  etincelle: (g, s) => {
    poly(
      g,
      '#fff27a',
      [0, -0.45, 0.12, -0.12, 0.45, 0, 0.12, 0.12, 0, 0.45, -0.12, 0.12, -0.45, 0, -0.12, -0.12],
      s,
    );
  },
  'chewing-gum': (g, s) => {
    g.fillStyle = '#ff7ab8';
    g.beginPath();
    g.ellipse(0, 0, 0.36 * s, 0.26 * s, 0, 0, Math.PI * 2);
    g.fill();
    disc(g, '#ffb3d6', -0.12, -0.08, 0.08, s);
  },
  petanque: (g, s) => {
    disc(g, '#8f99a3', 0, 0, 0.36, s);
    ring(g, '#5f6870', 0, 0, 0.24, 0.04, s);
    disc(g, '#d7dde2', -0.12, -0.13, 0.08, s);
  },
  'boule-disco': (g, s) => {
    disc(g, '#b8c4d0', 0, 0, 0.38, s);
    g.fillStyle = '#eef6ff';
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        if ((i + j) % 2 === 0 && i * i + j * j < 9) g.fillRect(i * 0.1 * s, j * 0.1 * s, 0.07 * s, 0.07 * s);
    rect(g, '#555', -0.02, -0.5, 0.04, 0.12, s);
  },
  'nuage-orage': (g, s) => {
    for (const [x, y, r] of [
      [-0.2, 0, 0.2],
      [0.05, -0.1, 0.25],
      [0.25, 0.02, 0.18],
    ] as const)
      disc(g, '#55606e', x, y, r, s);
    poly(
      g,
      '#ffe14d',
      [0.02, 0.1, 0.14, 0.1, 0.06, 0.26, 0.16, 0.26, -0.04, 0.5, 0.02, 0.32, -0.08, 0.32],
      s,
    );
  },
  montgolfiere: (g, s) => {
    disc(g, '#e53935', 0, -0.12, 0.32, s);
    poly(g, '#fbc02d', [-0.1, -0.42, 0.1, -0.42, 0.14, 0.15, -0.14, 0.15], s);
    rect(g, '#8a5a2b', -0.12, 0.3, 0.24, 0.14, s);
    rect(g, '#5a3d22', -0.1, 0.15, 0.02, 0.15, s);
    rect(g, '#5a3d22', 0.08, 0.15, 0.02, 0.15, s);
  },
  sac: (g, s) => {
    poly(g, '#c9a66b', [-0.25, -0.1, 0.25, -0.1, 0.3, 0.35, -0.3, 0.35], s);
    poly(g, '#a8854e', [-0.1, -0.1, 0.1, -0.1, 0.05, -0.3, -0.05, -0.3], s);
  },
  enclume: (g, s) => {
    poly(
      g,
      '#3a3f45',
      [
        -0.45, -0.25, 0.3, -0.25, 0.45, -0.12, 0.15, -0.05, 0.15, 0.15, 0.3, 0.3, -0.3, 0.3, -0.15, 0.15,
        -0.15, -0.05, -0.45, -0.1,
      ],
      s,
    );
    rect(g, '#6b737b', -0.4, -0.25, 0.65, 0.05, s);
  },
  'voiture-telecommandee': (g, s) => {
    poly(
      g,
      '#e53935',
      [-0.42, 0.1, -0.38, -0.08, -0.15, -0.1, -0.05, -0.25, 0.2, -0.25, 0.3, -0.08, 0.42, -0.05, 0.42, 0.1],
      s,
    );
    disc(g, '#222', -0.25, 0.14, 0.11, s);
    disc(g, '#222', 0.25, 0.14, 0.11, s);
    rect(g, '#8fd3ff', -0.02, -0.21, 0.18, 0.1, s);
    rect(g, '#999', 0.3, -0.45, 0.02, 0.2, s);
  },
  aimant: (g, s) => {
    g.strokeStyle = '#d32f2f';
    g.lineWidth = 0.2 * s;
    g.beginPath();
    g.arc(0, -0.05 * s, 0.25 * s, Math.PI, 0, true);
    g.stroke();
    rect(g, '#cfd6de', -0.35, -0.12, 0.2, 0.14, s);
    rect(g, '#cfd6de', 0.15, -0.12, 0.2, 0.14, s);
  },
  souffleur: (g, s) => {
    rect(g, '#f57c00', -0.4, -0.18, 0.32, 0.3, s);
    rect(g, '#555', -0.3, -0.32, 0.12, 0.14, s);
    poly(g, '#9e9e9e', [-0.08, -0.08, 0.45, -0.02, 0.45, 0.08, -0.08, 0.06], s);
  },
  skate: (g, s) => {
    poly(g, '#7b4fd6', [-0.45, -0.05, 0.45, -0.05, 0.4, 0.06, -0.4, 0.06], s);
    disc(g, '#f2c230', -0.28, 0.14, 0.07, s);
    disc(g, '#f2c230', 0.28, 0.14, 0.07, s);
  },
  aspirateur: (g, s) => {
    rect(g, '#1e88e5', -0.42, -0.1, 0.3, 0.3, s);
    disc(g, '#333', -0.35, 0.22, 0.06, s);
    disc(g, '#333', -0.18, 0.22, 0.06, s);
    rect(g, '#9e9e9e', -0.12, -0.02, 0.42, 0.07, s);
    poly(g, '#555', [0.28, -0.1, 0.45, -0.18, 0.45, 0.22, 0.28, 0.12], s);
  },
  echangeur: (g, s) => {
    poly(g, '#26c6da', [-0.4, -0.12, 0.2, -0.12, 0.2, -0.3, 0.45, -0.05, 0.2, 0.2, 0.2, 0.02, -0.4, 0.02], s);
    poly(
      g,
      '#ff7043',
      [0.4, 0.15, -0.2, 0.15, -0.2, 0.33, -0.45, 0.08, -0.2, -0.17, -0.2, 0.01, 0.4, 0.01],
      s,
    );
  },
  conque: (g, s) => {
    poly(g, '#f6c9a8', [-0.45, 0.1, 0.1, -0.35, 0.4, -0.15, 0.35, 0.25, -0.1, 0.3], s);
    poly(g, '#e89b7b', [-0.45, 0.1, -0.1, 0.3, -0.05, 0.12], s);
    ring(g, '#c9785a', 0.18, -0.02, 0.1, 0.04, s);
  },
  'trou-noir': (g, s) => {
    rect(g, 'rgba(190,225,255,0.45)', -0.3, -0.32, 0.6, 0.72, s);
    rect(g, '#9e9e9e', -0.32, -0.4, 0.64, 0.1, s);
    disc(g, '#7c4dff', 0, 0.06, 0.2, s);
    disc(g, '#0b0614', 0, 0.06, 0.13, s);
  },
  trampoline: (g, s) => {
    rect(g, '#1e88e5', -0.45, -0.1, 0.9, 0.08, s);
    rect(g, '#555', -0.4, -0.02, 0.05, 0.3, s);
    rect(g, '#555', 0.35, -0.02, 0.05, 0.3, s);
  },
  grappin: (g, s) => drawHook(g, 0, 0, s),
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
