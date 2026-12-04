/* L'application : enchaînement des écrans (titre, menu, réglages, partie, réseau) et boucle
   d'affichage qui fait vivre l'écran courant. */
import { loadMatchAssets } from '../assets/match-assets';
import { LanFlow } from '../net/lan-flow';
import type { MatchConfig } from '../sim/match/config';
import { h } from '../ui/dom';
import { helpScreen, menuScreen, settingsScreen, titleScreen } from '../ui/screens';
import { setupScreen } from '../ui/setup-screen';
import { GameScreen, type NetHooks } from './game-screen';
import { enterFullscreen, isStandalone, isTouch, toggleFullscreen } from './pwa';
import type { Screen } from './screen';
import { loadSetup, toConfig, type Setup } from './setup';

export class App {
  private screen: Screen | null = null;
  readonly setup: Setup = loadSetup();
  readonly lan = new LanFlow(this);

  constructor(
    private readonly ui: HTMLElement,
    readonly canvas: HTMLCanvasElement,
  ) {
    requestAnimationFrame((t) => this.loop(t));
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !(this.screen instanceof GameScreen)) this.screen?.back?.();
    });
  }

  show(s: Screen): void {
    this.screen?.leave?.();
    this.screen = s;
    this.ui.replaceChildren(s.el);
    this.canvas.classList.toggle('on', s.el.classList.contains('game-screen'));
  }

  private loop(now: number): void {
    requestAnimationFrame((t) => this.loop(t));
    try {
      this.screen?.frame?.(now);
    } catch (e) {
      console.error(e);
    }
  }

  title(): void {
    this.show(
      titleScreen(() => {
        if (isTouch()) void enterFullscreen();
        this.menu();
      }),
    );
  }

  menu(): void {
    const hint = isStandalone()
      ? null
      : 'Astuce : « Ajouter à l’écran d’accueil » (menu du navigateur) installe le jeu, en plein écran et sans connexion.';
    this.show(
      menuScreen(
        {
          local: () => this.setupLocal(),
          lan: () => this.lan.home(),
          help: () => this.show(helpScreen(() => this.menu())),
          settings: () =>
            this.show(
              settingsScreen(
                () => void toggleFullscreen(),
                () => this.menu(),
              ),
            ),
        },
        hint,
      ),
    );
  }

  setupLocal(): void {
    this.show(
      setupScreen(
        this.setup,
        () => {
          const camps = new Set(this.setup.teams.map((t) => t.camp));
          if (camps.size < 2) this.setup.teams.forEach((t, i) => (t.camp = i));
          void this.play(toConfig(this.setup));
        },
        () => this.menu(),
      ),
    );
  }

  loading(text: string): void {
    this.show({ el: h('div.screen.loading-screen', {}, h('div.loader'), h('p', {}, text)) });
  }

  /** Lance une partie (locale, ou hôte réseau avec `net`). */
  async play(cfg: MatchConfig, net?: NetHooks, again?: () => void): Promise<GameScreen> {
    this.loading('Préparation du terrain…');
    const assets = await loadMatchAssets(cfg);
    // laisse le temps d'afficher l'écran de chargement avant de peindre le terrain
    await new Promise((r) => setTimeout(r, 30));
    const screen = new GameScreen(
      this.canvas,
      cfg,
      assets,
      {
        again: again ?? (() => void this.play(toConfig(this.setup))),
        menu: () => (net ? this.lan.quit() : this.menu()),
      },
      net,
    );
    this.show(screen);
    return screen;
  }
}
