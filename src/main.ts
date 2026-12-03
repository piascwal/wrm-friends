/* Point d'entrée : polices, styles, application installable, puis l'écran titre. */
import '@fontsource/bungee/400.css';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import './style.css';
import { App } from './app/app';
import { setupPwa } from './app/pwa';
import { toConfig } from './app/setup';

setupPwa();
const app = new App(document.getElementById('ui')!, document.getElementById('game') as HTMLCanvasElement);
if (location.hash.startsWith('#demo')) {
  // démo : CPU contre CPU (sert aux captures d'écran et aux tests manuels)
  app.setup.teams.forEach((t) => (t.cpu = 5));
  void app.play(toConfig(app.setup));
} else app.title();

// développement : accès depuis la console (captures d'écran pilotées)
if (import.meta.env.DEV) Object.assign(window, { boumApp: app, boumConfig: () => toConfig(app.setup) });
