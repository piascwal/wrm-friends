/* Le jeu en Wi-Fi : chacun son téléphone sur le même réseau. Un appareil crée la partie (il fait
   tourner la simulation), les autres la rejoignent et jouent chacun une équipe ; le CPU complète. */
import { nettoiePseudo } from '@piascwal/lan-kit';
import type { App } from '../app/app';
import { loadMatchAssets } from '../assets/match-assets';
import { GameScreen } from '../app/game-screen';
import { fitMembers, teamConfigs } from '../app/setup';
import { randomSeed } from '../sim/core/rng';
import { resolveConfig, type MatchConfig } from '../sim/match/config';
import { h } from '../ui/dom';
import { LanGuest, type Game } from './guest';
import { LanHost } from './host';
import { hostLobbyView, guestLobbyView, lanScreen } from './lan-views';
import type { HostMessage, LobbyTeam } from './protocol';

const NAME_KEY = 'boum-friends:name';

function savedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export class LanFlow {
  private host: LanHost | null = null;
  private guest: LanGuest | null = null;
  private name = nettoiePseudo(savedName(), 'JOUEUR');
  private lastLobby: Extract<HostMessage, { t: 'lobby' }> | null = null;

  constructor(private readonly app: App) {}

  quit(): void {
    this.host?.close();
    this.guest?.close();
    this.host = this.guest = null;
    this.app.menu();
  }

  home(status = ''): void {
    const input = h('input.lan-input', {
      value: this.name,
      maxlength: 14,
      'aria-label': 'Ton pseudo',
    }) as HTMLInputElement;
    input.addEventListener('change', () => {
      this.name = nettoiePseudo(input.value, 'JOUEUR');
      input.value = this.name;
      try {
        localStorage.setItem(NAME_KEY, this.name);
      } catch {
        /* rien */
      }
    });
    const list = h('div.lan-list', {}, h('p.hint', {}, 'Recherche des parties sur ce Wi-Fi…'));
    this.app.show(
      lanScreen(
        'Jouer en Wi-Fi',
        () => this.quit(),
        h('label.lan-label', {}, 'Ton pseudo ', input),
        h('button.btn.btn-big', { onclick: () => void this.createGame() }, 'Créer une partie'),
        h('h2', {}, 'Rejoindre'),
        list,
        status ? h('p.lan-error', {}, status) : null,
        h(
          'p.hint',
          {},
          'Tous les appareils doivent être sur le même Wi-Fi (pas un Wi-Fi « invités » qui les isole).',
        ),
      ),
    );
    void this.searchGames(list);
  }

  private async searchGames(list: HTMLElement): Promise<void> {
    try {
      this.guest ??= await LanGuest.search();
    } catch {
      list.replaceChildren(h('p.lan-error', {}, 'Wi-Fi introuvable : vérifie ta connexion.'));
      return;
    }
    const g = this.guest;
    g.onGames = () => {
      const games = [...g.games.values()];
      list.replaceChildren(
        ...(games.length
          ? games.map((game) =>
              h(
                'button.lan-game',
                { disabled: game.enCours, onclick: () => void this.join(game) },
                h('b', {}, game.nom),
                h(
                  'span',
                  {},
                  game.enCours ? 'en cours' : `${game.joueurs} joueur${game.joueurs > 1 ? 's' : ''}`,
                ),
              ),
            )
          : [h('p.hint', {}, 'Aucune partie pour l’instant. Demande à un pote de créer la sienne.')]),
      );
    };
    g.onGames();
  }

  private async createGame(): Promise<void> {
    this.app.loading('Ouverture de la partie…');
    this.guest?.close();
    this.guest = null;
    const s = this.app.setup;
    fitMembers(s);
    const teams: LobbyTeam[] = s.teams.map((t, i) => ({
      ...t,
      members: [...t.members],
      owner: 0,
      who: i === 0 ? this.name : '',
      cpu: i === 0 ? 0 : Math.max(1, t.cpu),
    }));
    try {
      this.host = await LanHost.create(this.name, teams, s.perTeam, s.rules);
    } catch {
      this.home('Impossible de créer la partie : pas de réseau.');
      return;
    }
    this.host.onChange = () => this.hostLobby();
    this.hostLobby();
  }

  private hostLobby(): void {
    const host = this.host;
    if (!host || host.playing) return;
    this.app.show(
      hostLobbyView(
        host,
        () => this.quit(),
        () => void this.hostStart(),
      ),
    );
  }

  private config(teams: LobbyTeam[], perTeam: number, rules: LanHost['rules']): MatchConfig {
    const camps = new Set(teams.map((t) => t.camp));
    if (camps.size < 2) teams.forEach((t, i) => (t.camp = i));
    const setup = { teams, perTeam, rules };
    return resolveConfig(
      randomSeed(),
      teamConfigs(
        setup,
        teams.map((t) => t.owner),
      ),
      rules,
    );
  }

  private async hostStart(): Promise<void> {
    const host = this.host!;
    const cfg = this.config(host.teams, host.perTeam, host.rules);
    host.start(cfg);
    await this.app.play(
      cfg,
      { remote: (owner) => host.remote(owner), after: (m) => host.broadcast(m) },
      () => {
        host.end();
        this.hostLobby();
      },
    );
  }

  private async join(game: Game): Promise<void> {
    const g = this.guest!;
    this.app.loading(`Connexion à ${game.nom}…`);
    try {
      await g.join(game, this.name);
    } catch (e) {
      this.home((e as Error).message === 'complet' ? 'Cette partie est complète.' : 'Connexion impossible.');
      return;
    }
    g.onMessage = (msg) => this.guestMessage(msg);
    g.onClosed = () => this.home('La partie a été fermée.');
  }

  private guestMessage(msg: HostMessage): void {
    if (msg.t === 'lobby') {
      this.lastLobby = msg;
      if (!this.inGame) this.guestLobby();
    } else if (msg.t === 'start') void this.guestStart(msg.config);
    else if (msg.t === 'end') this.guestLobby();
    else if (msg.t === 'bye') this.home('L’hôte a fermé la partie.');
  }

  private guestLobby(): void {
    const msg = this.lastLobby;
    if (!msg) return;
    this.inGame = false;
    this.app.show(
      guestLobbyView(
        msg,
        (member, id) => this.guest?.pick(member, id),
        () => this.quit(),
      ),
    );
  }

  private inGame = false;

  private async guestStart(cfg: MatchConfig): Promise<void> {
    const g = this.guest!;
    this.inGame = true;
    this.app.loading('Préparation du terrain…');
    const assets = await loadMatchAssets(cfg);
    await new Promise((r) => setTimeout(r, 30));
    g.reset();
    const me = this.lastLobby?.you ?? 1;
    const wait = () =>
      this.app.show(lanScreen('Salon', () => this.quit(), h('p.hint', {}, 'En attente de l’hôte…')));
    const screen = new GameScreen(
      this.app.canvas,
      cfg,
      assets,
      { again: wait, menu: () => this.quit() },
      {},
      {
        me,
        sync: (m) => g.sync(m),
        send: (b) => g.send(b),
        order: (o) => g.order(o),
      },
    );
    this.app.show(screen);
  }
}
