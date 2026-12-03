import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Liste de tous les fichiers construits, pour que le service worker les mette en cache (hors ligne). */
function precache(): Plugin {
  return {
    name: 'precache',
    apply: 'build',
    closeBundle() {
      const dist = join(process.cwd(), 'dist');
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
          const p = join(dir, name);
          if (statSync(p).isDirectory()) walk(p);
          else if (!/(^|\/)(sw\.js|precache\.json)$/.test(p))
            files.push(`./${relative(dist, p).split('\\').join('/')}`);
        }
      };
      walk(dist);
      writeFileSync(join(dist, 'precache.json'), JSON.stringify(files));
      // le nom du cache change à chaque construction : la nouvelle version remplace l'ancienne
      const sw = join(dist, 'sw.js');
      writeFileSync(
        sw,
        readFileSync(sw, 'utf8').replace("'boum-friends-v1'", `'boum-friends-${Date.now()}'`),
      );
    },
  };
}

// base relative : le jeu marche aussi bien à la racine que dans un sous-dossier (GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [precache()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
