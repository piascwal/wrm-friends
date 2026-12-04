/* L'écran de partie : boucle à pas fixe (60 images par seconde), commandes du joueur dont c'est le
   tour (clavier, boutons, gestes) ou du CPU, rendu, sons, sac d'armes, pause et résultats.
   En réseau, l'hôte y branche les commandes des invités et l'envoi des instantanés. */
import type { MatchAssets } from '../assets/match-assets';
import { sfx } from '../audio/sfx';
import { Gestures } from '../input/gestures';
import { GamepadInput } from '../input/gamepad';
import { Keyboard } from '../input/keyboard';
import { TouchPad } from '../input/touch-pad';
import { Renderer } from '../render/renderer';
import { Brain } from '../sim/ai/brain';
import type { Buttons, Order } from '../sim/core/controls';
import type { GameEvent } from '../sim/match/events';
import type { MatchConfig } from '../sim/match/config';
import { Match } from '../sim/match/match';
import { weaponById } from '../sim/weapons/catalog';
import { h } from '../ui/dom';
import { pauseMenu } from '../ui/pause-menu';
import { resultsPanel } from '../ui/results';
import { weaponMenu } from '../ui/weapon-menu';
import { padMode } from './pwa';
import type { Screen } from './screen';

const STEP = 1000 / 60;

export interface NetHooks {
  /** commandes d'un invité (propriétaire n) pour l'image en cours */
  remote?: (owner: number) => { buttons: Buttons; orders: Order[] };
  /** après chaque image : envoi de l'instantané et des événements */
  after?: (m: Match) => void;
}

/** Un invité : il ne simule pas, il recopie les instantanés de l'hôte et lui envoie ses commandes. */
export interface GuestLink {
  /** propriétaire des équipes de cet appareil */
  me: number;
  /** recopie le dernier instantané reçu dans la partie ; renvoie les événements reçus depuis */
  sync: (m: Match) => GameEvent[];
  send: (buttons: Buttons) => void;
  order: (o: Order) => void;
}

export interface GameExits {
  again: () => void;
  menu: () => void;
}

export class GameScreen implements Screen {
  readonly el: HTMLElement;
  readonly match: Match;
  private readonly renderer: Renderer;
  private readonly pad = new TouchPad();
  private readonly keys: Keyboard;
  private readonly gamepad: GamepadInput;
  private readonly gestures: Gestures;
  private brain: Brain | null = null;
  private turn = -1;
  private orders: Order[] = [];
  private last = 0;
  private acc = 0;
  private paused = false;
  private modal: HTMLElement | null = null;
  private overShown = false;
  private overT = 0;
  private readonly bar: HTMLElement;

  constructor(
    canvas: HTMLCanvasElement,
    config: MatchConfig,
    private readonly assets: MatchAssets,
    private readonly exits: GameExits,
    private readonly net: NetHooks = {},
    private readonly guest: GuestLink | null = null,
  ) {
    this.match = new Match(config);
    this.renderer = new Renderer(canvas, this.match, assets, !guest);
    this.bar = h(
      'div.game-bar',
      {},
      h('button.gb-btn.gb-weapons', { onclick: () => this.openWeapons() }, 'ARMES'),
      h('button.gb-btn', { onclick: () => this.openPause(), 'aria-label': 'Pause' }, 'II'),
    );
    this.el = h('div.screen.game-screen', {}, this.bar, this.pad.el);
    this.updatePad();
    this.keys = new Keyboard({
      weapons: () => (this.modal ? this.closeModal() : this.openWeapons()),
      pause: () => (this.modal ? this.closeModal() : this.openPause()),
      fuse: (s) => this.localOrder({ t: 'fuse', s }),
    });
    this.gamepad = new GamepadInput({
      weapons: () => (this.modal ? this.closeModal() : this.openWeapons()),
      pause: () => (this.modal ? this.closeModal() : this.openPause()),
    });
    this.gestures = new Gestures(canvas, () => this.renderer.cam, {
      tap: (x, y) => this.tap(x, y),
      recenter: () => this.renderer.cam.resetZoom(),
    });
    addEventListener('resize', this.onResize);
    this.renderer.events(this.match.world.events);
    this.newTurn();
  }

  private readonly onResize = () => this.renderer.resize();

  /** Affiche ou cache les boutons de jeu à l'écran. */
  private updatePad(): void {
    this.el.classList.toggle('touch', padMode() === 'on');
  }

  /** Le tour se joue-t-il sur cet appareil, par un humain ? */
  private get localTurn(): boolean {
    const t = this.match.currentTeam.cfg;
    return t.cpu === 0 && t.owner === (this.guest?.me ?? 0);
  }

  private localOrder(o: Order): void {
    if (!this.localTurn) return;
    if (this.guest) this.guest.order(o);
    else this.orders.push(o);
  }

  private tap(x: number, y: number): void {
    const def = weaponById(this.match.weapon);
    if (def?.target && this.localTurn && this.match.phase === 'play') this.localOrder({ t: 'target', x, y });
  }

  private newTurn(): void {
    const m = this.match;
    this.turn = m.turns;
    const t = m.currentTeam.cfg;
    this.brain = t.cpu > 0 && !this.guest ? new Brain(t.cpu) : null;
    this.pad.reset();
    this.el.classList.toggle('their-turn', !this.localTurn);
    if (this.modal?.classList.contains('weapon-menu')) this.closeModal();
  }

  private inputs(): { buttons: Buttons; orders: Order[] } {
    const m = this.match;
    const t = m.currentTeam.cfg;
    if (m.phase === 'over') return { buttons: 0, orders: [] };
    if (this.brain) return this.brain.tick(m);
    if (t.owner !== 0) return this.net.remote?.(t.owner) ?? { buttons: 0, orders: [] };
    const orders = this.orders;
    this.orders = [];
    const buttons = this.modal ? 0 : this.held;
    return { buttons, orders };
  }

  /** Boutons tenus sur cet appareil : clavier, manette et boutons à l'écran. */
  private get held(): Buttons {
    return this.keys.buttons | this.gamepad.buttons | this.pad.buttons;
  }

  private stepOnce(): void {
    const m = this.match;
    const { buttons, orders } = this.inputs();
    for (const o of orders) m.order(o);
    m.step(buttons);
    this.renderer.events(m.events);
    for (const ev of m.events) sfx.event(ev);
    this.net.after?.(m);
    if (m.turns !== this.turn) this.newTurn();
  }

  /** Invité : on recopie l'hôte et on lui envoie nos boutons. */
  private guestFrame(): number {
    const g = this.guest!;
    const evs = g.sync(this.match);
    this.renderer.events(evs);
    for (const ev of evs) sfx.event(ev);
    g.send(this.localTurn && !this.modal ? this.held : 0);
    if (this.match.turns !== this.turn) this.newTurn();
    return 1;
  }

  frame(now: number): void {
    const dt = this.last ? Math.min(100, now - this.last) : STEP;
    this.last = now;
    this.gamepad.poll();
    let steps = 0;
    if (this.guest) steps = this.guestFrame();
    else if (!this.paused) {
      this.acc += dt;
      while (this.acc >= STEP && steps < 4) {
        this.acc -= STEP;
        this.stepOnce();
        steps++;
      }
      if (steps === 4) this.acc = 0;
    }
    this.renderer.draw(dt / 1000, steps);
    if (this.match.phase === 'over' && !this.overShown && ++this.overT > 150) this.showResults();
  }

  private openWeapons(): void {
    const m = this.match;
    if (!this.localTurn || (m.phase !== 'play' && m.phase !== 'intro')) return;
    this.setModal(
      weaponMenu(m, this.assets, {
        pick: (id) => {
          this.localOrder({ t: 'weapon', id });
          this.closeModal();
        },
        fuse: (s) => {
          this.localOrder({ t: 'fuse', s });
          this.closeModal();
        },
        skip: () => {
          this.localOrder({ t: 'skip' });
          this.closeModal();
        },
        surrender: () => {
          this.localOrder({ t: 'surrender' });
          this.closeModal();
        },
        close: () => this.closeModal(),
      }),
    );
  }

  private openPause(): void {
    // en réseau, la partie continue pendant la pause (les autres jouent)
    this.paused = !this.net.after && !this.guest;
    this.setModal(
      pauseMenu({
        resume: () => this.closeModal(),
        quit: () => this.quit(),
        padChanged: () => this.updatePad(),
      }),
    );
  }

  private setModal(el: HTMLElement): void {
    this.modal?.remove();
    this.modal = el;
    this.pad.reset();
    this.el.append(el);
  }

  private closeModal(): void {
    this.modal?.remove();
    this.modal = null;
    this.paused = false;
  }

  private showResults(): void {
    this.overShown = true;
    this.setModal(
      resultsPanel(this.match, this.assets, { again: () => this.exits.again(), menu: () => this.quit() }),
    );
  }

  private quit(): void {
    this.exits.menu();
  }

  back(): void {
    if (this.modal) this.closeModal();
    else this.openPause();
  }

  leave(): void {
    this.keys.dispose();
    this.gestures.dispose();
    removeEventListener('resize', this.onResize);
  }
}
