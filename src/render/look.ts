/* L'apparence de chaque thème : ciel, plans du paysage, sol (couches, surface), eau, ambiance, et les
   objets de la banque enfouis dans la terre. */
import type { ThemeId } from '../sim/terrain/themes';

export type RGB = [number, number, number];

export interface Look {
  sky: [string, string, string];
  sun: { x: number; y: number; r: number; color: string; glow: string };
  stars: boolean;
  cloud: string | null;
  /** plans du paysage, du plus lointain au plus proche : couleur, hauteur (part de la carte) */
  far: {
    color: string;
    light: string;
    height: number;
    rough: number;
    snow?: string;
    kind?: 'ville' | 'volcan';
  };
  mid: { color: string; light: string; height: number; props: string[] };
  near: { color: string; height: number; props: string[] };
  soil: { a: RGB; b: RGB; strata: RGB; dark: RGB; pebble: RGB };
  top: { color: RGB; dark: RGB; light: RGB; depth: number; tuft: string | null };
  water: { top: string; deep: string; foam: string; lava?: boolean };
  ambient: 'feuilles' | 'neige' | 'sable' | 'bruine' | 'confettis' | 'cendres';
  /** petits éléments dessinés dans la terre */
  extras: ('os' | 'fossile' | 'racine' | 'cristal' | 'coquillage' | 'braise')[];
}

export const TEAM_COLORS = ['#ef4438', '#3b82f6', '#3fc153', '#f5c518'];
export const TEAM_DARK = ['#8c1d15', '#1d4596', '#1f6e2c', '#8a6b00'];

/** Objets de la banque enfouis dans la terre, par thème. */
export const EMBEDDED: Partial<Record<ThemeId, string[]>> = {
  foret: ['rocher', 'souche', 'tronc', 'pneus', 'tonneau'],
  plage: ['rocher', 'tonneau', 'pneus', 'caisse'],
  neige: ['rocher-neige', 'cairn', 'tronc'],
  lande: ['cairn', 'menhir', 'rocher', 'tonneau'],
  festival: ['pneus', 'poubelle', 'voiture', 'tonneau', 'borne', 'boite'],
  volcan: ['rocher', 'cairn', 'tonneau'],
};

export const LOOKS: Record<ThemeId, Look> = {
  foret: {
    sky: ['#4f9de8', '#a9d4f5', '#fff0cf'],
    sun: { x: 0.78, y: 0.2, r: 34, color: '#fff6c8', glow: 'rgba(255,236,170,0.55)' },
    stars: false,
    cloud: 'rgba(255,255,255,0.85)',
    far: { color: '#7b92b8', light: '#a9b9d4', height: 0.55, rough: 0.9, snow: '#eef3fb' },
    mid: { color: '#3f7a4a', light: '#5d9a5c', height: 0.36, props: ['sapin', 'arbre', 'sapin'] },
    near: { color: '#25502f', height: 0.2, props: ['sapin', 'buisson', 'arbre'] },
    soil: {
      a: [139, 90, 48],
      b: [104, 66, 33],
      strata: [160, 112, 64],
      dark: [52, 32, 18],
      pebble: [120, 108, 96],
    },
    top: { color: [76, 175, 80], dark: [38, 112, 44], light: [150, 214, 92], depth: 9, tuft: '#5cbf4f' },
    water: { top: '#3d86d8', deep: '#123a6b', foam: '#cfe8ff' },
    ambient: 'feuilles',
    extras: ['racine', 'os', 'fossile'],
  },
  plage: {
    sky: ['#1fa7d9', '#8fdcef', '#fff2c4'],
    sun: { x: 0.25, y: 0.16, r: 40, color: '#fffbe0', glow: 'rgba(255,240,180,0.6)' },
    stars: false,
    cloud: 'rgba(255,255,255,0.9)',
    far: { color: '#5d9fb0', light: '#8cc3cf', height: 0.32, rough: 0.6 },
    mid: { color: '#3c8a7a', light: '#5fae95', height: 0.26, props: ['palmier', 'palmier', 'figuier'] },
    near: { color: '#2a6156', height: 0.16, props: ['palmier', 'parasol', 'plante'] },
    soil: {
      a: [214, 176, 112],
      b: [190, 146, 86],
      strata: [232, 204, 148],
      dark: [110, 80, 44],
      pebble: [236, 226, 206],
    },
    top: { color: [244, 216, 140], dark: [214, 180, 104], light: [255, 238, 186], depth: 8, tuft: '#7cbf5a' },
    water: { top: '#22c0cf', deep: '#0b4f73', foam: '#e6fbff' },
    ambient: 'sable',
    extras: ['coquillage', 'fossile', 'os'],
  },
  neige: {
    sky: ['#7fb0de', '#cfe3f5', '#f3f8fc'],
    sun: { x: 0.7, y: 0.18, r: 28, color: '#ffffff', glow: 'rgba(255,255,255,0.5)' },
    stars: false,
    cloud: 'rgba(250,252,255,0.9)',
    far: { color: '#8aa3c2', light: '#b9cbe0', height: 0.62, rough: 1, snow: '#ffffff' },
    mid: { color: '#5c7894', light: '#7d97b0', height: 0.38, props: ['sapin', 'sapin', 'erable-neige'] },
    near: { color: '#3a536b', height: 0.2, props: ['sapin', 'buisson-neige'] },
    soil: {
      a: [128, 150, 172],
      b: [100, 121, 143],
      strata: [176, 198, 216],
      dark: [44, 62, 82],
      pebble: [210, 226, 240],
    },
    top: { color: [250, 252, 255], dark: [196, 216, 234], light: [255, 255, 255], depth: 11, tuft: null },
    water: { top: '#6aa0cc', deep: '#1c3d5c', foam: '#ffffff' },
    ambient: 'neige',
    extras: ['cristal', 'fossile', 'os'],
  },
  lande: {
    sky: ['#7d97a8', '#b9c9cf', '#ece6d6'],
    sun: { x: 0.3, y: 0.22, r: 30, color: '#f4eedc', glow: 'rgba(244,238,220,0.45)' },
    stars: false,
    cloud: 'rgba(225,230,232,0.92)',
    far: { color: '#73808c', light: '#9aa5ad', height: 0.4, rough: 0.7 },
    mid: { color: '#5f5a7a', light: '#7f7a98', height: 0.3, props: ['menhir', 'arbre', 'dolmen'] },
    near: { color: '#3e4a37', height: 0.17, props: ['buisson', 'menhir', 'lavande'] },
    soil: {
      a: [122, 110, 96],
      b: [100, 89, 76],
      strata: [146, 132, 114],
      dark: [44, 39, 34],
      pebble: [170, 166, 158],
    },
    top: { color: [104, 142, 58], dark: [62, 96, 36], light: [146, 176, 84], depth: 8, tuft: '#9b6bb3' },
    water: { top: '#4f8190', deep: '#173540', foam: '#dcecef' },
    ambient: 'bruine',
    extras: ['racine', 'os', 'fossile'],
  },
  festival: {
    sky: ['#5b3e8a', '#f0846a', '#ffd79a'],
    sun: { x: 0.62, y: 0.42, r: 46, color: '#ffe3a1', glow: 'rgba(255,170,110,0.55)' },
    stars: false,
    cloud: 'rgba(255,214,200,0.7)',
    far: { color: '#5a3f78', light: '#7d5f9b', height: 0.5, rough: 0.3, kind: 'ville' },
    mid: { color: '#3f3258', light: '#5a4977', height: 0.3, props: ['platane', 'lampadaire', 'platane'] },
    near: { color: '#2a2238', height: 0.16, props: ['lampadaire', 'barriere', 'poubelle'] },
    soil: {
      a: [112, 94, 86],
      b: [90, 76, 70],
      strata: [148, 80, 62],
      dark: [40, 32, 30],
      pebble: [160, 150, 140],
    },
    top: { color: [168, 162, 150], dark: [110, 104, 96], light: [206, 200, 188], depth: 7, tuft: '#6fae4c' },
    water: { top: '#2f7fa3', deep: '#0f2f45', foam: '#d8f1ff' },
    ambient: 'confettis',
    extras: ['os', 'fossile'],
  },
  volcan: {
    sky: ['#1c0b16', '#5e1a1c', '#e2622b'],
    sun: { x: 0.2, y: 0.18, r: 26, color: '#ffb38a', glow: 'rgba(255,120,60,0.5)' },
    stars: true,
    cloud: 'rgba(70,40,45,0.8)',
    far: { color: '#3a1d24', light: '#5a2a2c', height: 0.65, rough: 1, kind: 'volcan' },
    mid: { color: '#2b1719', light: '#43231f', height: 0.34, props: ['rocher', 'tronc'] },
    near: { color: '#1a0e0f', height: 0.18, props: ['rocher', 'souche'] },
    soil: {
      a: [70, 58, 58],
      b: [52, 43, 44],
      strata: [140, 52, 20],
      dark: [20, 14, 14],
      pebble: [96, 84, 84],
    },
    top: { color: [96, 86, 84], dark: [58, 50, 50], light: [140, 126, 120], depth: 7, tuft: null },
    water: { top: '#ff8a1e', deep: '#b0200a', foam: '#ffe08a', lava: true },
    ambient: 'cendres',
    extras: ['braise', 'cristal', 'os'],
  },
};
