/* Un invité : cherche les parties annoncées sur le Wi-Fi, s'y connecte, envoie ses boutons et ses
   ordres, reçoit les instantanés et les événements de l'hôte. */
import { Annuaire, Liaison, Veille, salonsDuReseau, type Annonce, type Signal } from '@piascwal/lan-kit';
import type { Buttons, Order } from '../sim/core/controls';
import type { GameEvent } from '../sim/match/events';
import type { Match } from '../sim/match/match';
import { APP, readHostMessage, validateAnnounce, type Announce, type HostMessage } from './protocol';
import { applySnapshot } from './snapshot';

export type Game = Annonce<Announce>;

export class LanGuest {
  readonly games = new Map<string, Game>();
  onGames: () => void = () => {};
  onMessage: (m: HostMessage) => void = () => {};
  onClosed: () => void = () => {};
  private link: Liaison | null = null;
  private watch: Veille | null = null;
  private answer: ((s: Signal) => void) | null = null;
  private snap: ArrayBuffer | null = null;
  private evs: GameEvent[] = [];

  private constructor(
    private readonly dir: Annuaire<Announce>,
    private readonly ips: string[],
  ) {}

  static async search(): Promise<LanGuest> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    const dir = new Annuaire<Announce>({ app: APP, salons, valideContenu: validateAnnounce });
    await dir.ouvre();
    const g = new LanGuest(dir, ipsPubliques);
    dir.onAnnonce = (a) => {
      g.games.set(a.id, a);
      g.onGames();
    };
    dir.onRetrait = (id) => {
      g.games.delete(id);
      g.onGames();
    };
    dir.onSignal = (_from, _salon, sig) => g.answer?.(sig);
    dir.ecouteAnnonces();
    return g;
  }

  /** Rejoint une partie ; lève une erreur si l'hôte refuse ou si la liaison échoue. */
  async join(game: Game, name: string): Promise<void> {
    const link = new Liaison(true, this.ips);
    const sdp = await link.creeOffre();
    const reply = new Promise<Signal>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('pas de réponse')), 12_000);
      this.answer = (s) => {
        clearTimeout(t);
        resolve(s);
      };
    });
    await this.dir.signale(game.id, game.salon, { type: 'offre', sdp, nom: name, spect: false });
    const r = await reply;
    this.answer = null;
    if (r.type !== 'reponse') {
      link.ferme();
      throw new Error(r.type === 'refus' ? 'complet' : 'refus');
    }
    await link.accepteReponse(r.sdp);
    await link.ouverte();
    this.bind(link);
    link.envoieCtrl({ t: 'hello', name });
  }

  private bind(link: Liaison): void {
    this.link = link;
    this.watch = new Veille(link, () => link.ferme());
    link.onCtrl = (o) => {
      if (this.watch!.recu(o as { t: string })) return;
      const m = readHostMessage(o);
      if (!m) return;
      if (m.t === 'ev') this.evs.push(...m.evs);
      else this.onMessage(m);
    };
    link.onJeu = (data) => {
      this.watch!.recuJeu();
      this.snap = data;
    };
    link.onFerme = () => {
      this.watch?.arrete();
      this.onClosed();
    };
  }

  /** Recopie le dernier instantané ; renvoie les événements reçus depuis la dernière fois. */
  sync(m: Match): GameEvent[] {
    if (this.snap) applySnapshot(m, this.snap);
    this.snap = null;
    const evs = this.evs;
    this.evs = [];
    return evs;
  }

  /** Oublie ce qui a été reçu avant le début de la partie. */
  reset(): void {
    this.snap = null;
    this.evs = [];
  }

  pick(member: number, id: string): void {
    this.link?.envoieCtrl({ t: 'pick', member, id });
  }

  order(o: Order): void {
    this.link?.envoieCtrl({ t: 'order', o });
  }

  send(b: Buttons): void {
    this.link?.envoieJeu(new Uint8Array([b]).buffer);
  }

  close(): void {
    this.watch?.arrete();
    this.link?.ferme();
    this.dir.ferme();
  }
}
