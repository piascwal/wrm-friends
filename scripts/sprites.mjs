/* Récupère les images de la banque de sprites (sprite-bank) dans public/assets/ :
   - trouve la version voulue (sprites.json : « v2 » = la plus récente des v2.x, ou une version exacte),
   - télécharge cette version, copie les seules images dont le jeu a besoin (needs.json),
   - les réduit à la taille utile au jeu (petits personnages : inutile d'embarquer du 600 px).
   Pour travailler sur une copie locale de la banque : npm run sprites -- --local ../sprite-bank */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname;
const config = JSON.parse(readFileSync(join(ROOT, 'sprites.json'), 'utf8'));
const needs = JSON.parse(readFileSync(join(ROOT, 'needs.json'), 'utf8'));
const DEST = join(ROOT, 'public', 'assets');

/** Le tag le plus récent qui correspond à la version demandée (« v2 » → v2.12). */
function resolveTag(repo, version) {
  if (/^v\d+\.\d+$/.test(version)) return version;
  const out = execFileSync('git', ['ls-remote', '--tags', repo], { encoding: 'utf8' });
  const tags = [...out.matchAll(/refs\/tags\/(v(\d+)\.(\d+))$/gm)]
    .filter((m) => `v${m[2]}` === version)
    .sort((a, b) => Number(a[3]) - Number(b[3]));
  if (!tags.length) throw new Error(`Aucune version ${version} dans ${repo}`);
  return tags.at(-1)[1];
}

/** Télécharge et décompresse une version de la banque ; renvoie son dossier. */
function download(repo, tag) {
  const dir = mkdtempSync(join(tmpdir(), 'sprite-bank-'));
  const [, owner, name] = repo.match(/github\.com\/([^/]+)\/([^/.]+)/);
  const url = `https://codeload.github.com/${owner}/${name}/tar.gz/refs/tags/${tag}`;
  execFileSync('sh', ['-c', `curl -fsSL "${url}" | tar -xz -C "${dir}" --strip-components=1`], {
    stdio: 'inherit',
  });
  return dir;
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** Taille maximale (plus grand côté) selon le dossier et le nom de l'image. */
function maxSize(rel) {
  if (rel.startsWith('characters/'))
    return rel.includes('/head_') || rel.endsWith('portrait.webp') ? 160 : 220;
  if (rel.startsWith('npcs/')) return 160;
  return 256;
}

/** WebP sans perte : en-tête RIFF….WEBPVP8L. */
const isLossless = (buf) => buf.toString('latin1', 8, 16) === 'WEBPVP8L';

/** Réduit chaque image copiée (même nom de fichier : les fiches restent valables). */
async function shrink(dir) {
  let n = 0;
  for (const file of walk(dir)) {
    if (!/\.(png|webp)$/.test(file)) continue;
    const rel = relative(dir, file);
    const size = maxSize(rel);
    // objets et animaux : on retire les marges transparentes (la largeur de la fiche est celle de l'objet)
    const source = readFileSync(file);
    const trimmed = rel.startsWith('characters/')
      ? source
      : await sharp(source).trim({ threshold: 2 }).png().toBuffer();
    const img = sharp(trimmed).resize(size, size, { fit: 'inside', withoutEnlargement: true });
    // une image sans perte (PNG, ou WebP sans perte : vrai pixel art de la banque) le reste
    const buf = file.endsWith('.png')
      ? await img.png({ compressionLevel: 9, palette: false }).toBuffer()
      : await img.webp(isLossless(source) ? { lossless: true } : { quality: 86 }).toBuffer();
    writeFileSync(file, buf);
    n++;
  }
  return n;
}

const args = process.argv.slice(2);
const localIndex = args.indexOf('--local');
const local = localIndex >= 0;
const tag = local ? null : resolveTag(config.repo, config.version);
const bank = local ? args[localIndex + 1] : download(config.repo, tag);
const label = local ? `copie locale ${bank}` : tag;

const copy = await import(pathToFileURL(join(bank, 'scripts', 'copy-for-game.mjs')).href);
rmSync(DEST, { recursive: true, force: true });
mkdirSync(DEST, { recursive: true });
const chars = copy.copyForNeeds(needs, join(DEST, 'characters'));
const props = copy.copyPropsForNeeds(needs, join(DEST, 'props'));
const npcs = copy.copyNpcsForNeeds(needs, join(DEST, 'npcs'));
const shrunk = await shrink(DEST);
writeFileSync(join(DEST, 'version.json'), `${JSON.stringify({ bank: label }, null, 2)}\n`);
console.log(
  `Banque ${label} : ${chars.characters} personnages (${chars.copied} images), ` +
    `${props.props} objets, ${npcs.npcs} animaux ; ${shrunk} images réduites`,
);
if (!local) rmSync(bank, { recursive: true, force: true });

const { makeIcons } = await import('./icons.mjs');
await makeIcons();
console.log('Icônes de l’application : public/icons/');
