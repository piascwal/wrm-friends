/* Icônes de l'application (écran d'accueil du téléphone), faites à partir des images de la banque :
   ciel orangé, colline de terre, un pote et un baril explosif. public/icons/ n'est pas versionné. */
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const ASSETS = join(ROOT, 'public', 'assets');
const OUT = join(ROOT, 'public', 'icons');

function background(size) {
  const s = size;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a2a7a"/><stop offset="0.55" stop-color="#f08a3c"/><stop offset="1" stop-color="#ffd27a"/>
      </linearGradient>
      <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8a5a32"/><stop offset="1" stop-color="#4a2c18"/>
      </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#sky)"/>
    <circle cx="72" cy="30" r="12" fill="#fff3c4" opacity="0.85"/>
    <path d="M0 74 C18 60 30 70 46 64 C62 58 70 72 100 62 L100 100 L0 100 Z" fill="url(#soil)"/>
    <path d="M0 74 C18 60 30 70 46 64 C62 58 70 72 100 62 L100 67 C70 77 62 63 46 69 C30 75 18 65 0 79 Z" fill="#5fae3a"/>
    <circle cx="30" cy="86" r="3" fill="#6b4426"/><circle cx="70" cy="84" r="2.4" fill="#6b4426"/>
  </svg>`;
  return Buffer.from(svg);
}

async function layer(file, size) {
  return sharp(file).resize(size, size, { fit: 'inside' }).png().toBuffer();
}

async function icon(size, name, inset) {
  const inner = size - 2 * inset;
  const hero = await layer(join(ASSETS, 'characters', 'lolo', 'head_ready.webp'), Math.round(inner * 0.62));
  const heroMeta = await sharp(hero).metadata();
  // la banque range ses objets en WebP sans perte ; PNG dans les versions plus anciennes
  const webp = join(ASSETS, 'props', 'baril', 'image.webp');
  const barrelFile = existsSync(webp) ? webp : join(ASSETS, 'props', 'baril', 'image.png');
  const barrel = await layer(barrelFile, Math.round(inner * 0.36));
  await sharp(background(size))
    .composite([
      {
        input: hero,
        left: inset + Math.round(inner * 0.06),
        top: size - inset - heroMeta.height - Math.round(inner * 0.1),
      },
      {
        input: barrel,
        left: size - inset - Math.round(inner * 0.4),
        top: size - inset - Math.round(inner * 0.42),
      },
    ])
    .png()
    .toFile(join(OUT, name));
}

export async function makeIcons() {
  mkdirSync(OUT, { recursive: true });
  await icon(192, 'icon-192.png', 10);
  await icon(512, 'icon-512.png', 24);
  // « maskable » : le système peut rogner jusqu'à 20 % du bord
  await icon(512, 'maskable-512.png', 90);
  await icon(180, 'apple-touch-icon.png', 10);
  await icon(64, 'favicon.png', 3);
}
