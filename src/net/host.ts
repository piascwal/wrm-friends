/* L'hôte d'une partie en Wi-Fi : il annonce sa partie, accueille jusqu'à trois invités (une équipe
   chacun), fait tourner la partie et leur envoie un instantané à chaque image, plus les événements. */
import { Annuaire, Liaison, Limiteur, Veille, salonsDuReseau, type Signal } from '@piascwal/lan-kit';
import type { Buttons, Order } from '../sim/core/controls';
import type { MatchConfig, Rules } from '../sim/match/config';
import type { Match } from '../sim/match/match';
import { encodeSnapshot } from './snapshot';
import {
  APP,
  readGuestMessage,
  validateAnnounce,
  type Announce,
  type HostMessage,
  type LobbyTeam,
} from './protocol';

interface Member {
  link: Liaison;
  watch: Veille | null;
  owner: number;
  name: string;
  buttons: Buttons;
  orders: Order[];
  limit: Limiteur;
}

export class LanHost {
  teams: LobbyTeam[];
  perTeam: number;
  rules: Rules;
  playing = false;
  onChange: () => void = () => {};
  private members: Member[] = [];
  private closed = false;

  private constructor(
    private readonly dir: Annuaire<Announce>,
    private readonly ips: string[],
    readonly name: string,
    teams: LobbyTeam[],
    perTeam: number,
    rules: Rules,
  ) {
    this.teams = teams;
    this.perTeam = perTeam;
    this.rules = { ...rules };
  }

  static async create(name: string, teams: LobbyTeam[], perTeam: number, rules: Rules): Promise<LanHost> {
    const { salons, ipsPubliques } = await salonsDuReseau(APP);
    const dir = new Annuaire<Announce>({
      app: APP,
      salons,
      valideContenu: validateAnnounce,
      testament: true,
    });
    await dir.ouvre();
    const host = new LanHost(dir, ipsPubliques, name, teams, perTeam, rules);
    dir.onSignal = (from, salon, sig) => void host.onSignal(from, salon, sig);
    host.announce();
    return host;
  }

  private announce(): void {
    if (this.closed) return;
    this.dir.annonce({ nom: this.name, joueurs: 1 + this.members.length, enCours: this.playing });
  }

  private async onSignal(from: string, salon: number, sig: Signal): Promise<void> {
    if (sig.type !== 'offre' || this.closed) return;
    if (this.members.length >= 3 || this.playing) {
      await this.dir.signale(from, salon, { type: 'refus', raison: 'complet' });
      return;
    }
    const link = new Liaison(true, this.ips);
    try {
      const sdp = await link.accepteOffre(sig.sdp);
      await this.dir.signale(from, salon, { type: 'reponse', sdp });
      await link.ouverte();
    } catch {
      link.ferme();
      return;
    }
    this.welcome(link, sig.nom);
  }

  private freeOwner(): number {
    for (let k = 1; k <= 3; k++) if (!this.members.some((m) => m.owner === k)) return k;
    return 3;
  }

  private welcome(link: Liaison, name: string): void {
    const m: Member = {
      link,
      watch: null,
      owner: this.freeOwner(),
      name,
      buttons: 0,
      orders: [],
      limit: new Limiteur(40, 80),
    };
    m.watch = new Veille(link, () => link.ferme());
    this.members.push(m);
    this.seat(m);
    link.onCtrl = (o) => {
      if (m.watch!.recu(o as { t: string })) return;
      if (!m.limit.accepte()) return;
      const msg = readGuestMessage(o);
      if (!msg) return;
      if (msg.t === 'hello') {
        m.name = msg.name;
        for (const t of this.teams) if (t.owner === m.owner) t.who = msg.name;
        this.changed();
      } else if (msg.t === 'pick') {
        const team = this.teams.find((t) => t.owner === m.owner);
        if (team && msg.member < team.members.length) team.members[msg.member] = msg.id;
        this.changed();
      } else if (m.orders.length < 20) m.orders.push(msg.o);
    };
    link.onJeu = (data) => {
      m.watch!.recuJeu();
      if (data.byteLength >= 1) m.buttons = new Uint8Array(data)[0]!;
    };
    link.onFerme = () => this.leave(m);
    this.changed();
  }

  /** Donne une équipe à l'invité : la première équipe CPU, sinon une nouvelle. */
  private seat(m: Member): void {
    let team = this.teams.find((t) => t.owner === 0 && t.cpu > 0);
    if (!team && this.teams.length < 4) {
      team = { members: [], cpu: 0, camp: this.teams.length, owner: m.owner, who: m.name };
      this.teams.push(team);
    }
    if (!team) return;
    Object.assign(team, { cpu: 0, owner: m.owner, who: m.name });
  }

  private leave(m: Member): void {
    m.watch?.arrete();
    this.members = this.members.filter((x) => x !== m);
    // l'équipe de l'invité parti est reprise par le CPU
    for (const t of this.teams) if (t.owner === m.owner) Object.assign(t, { owner: 0, cpu: 3, who: '' });
    this.onLeave(m.owner);
    this.changed();
  }

  onLeave: (owner: number) => void = () => {};

  changed(): void {
    for (const m of this.members)
      this.send(m, { t: 'lobby', you: m.owner, teams: this.teams, perTeam: this.perTeam, rules: this.rules });
    this.announce();
    this.onChange();
  }

  private send(m: Member, msg: HostMessage): void {
    m.link.envoieCtrl(msg);
  }

  start(config: MatchConfig): void {
    this.playing = true;
    for (const m of this.members) this.send(m, { t: 'start', config });
    this.announce();
  }

  end(): void {
    this.playing = false;
    for (const m of this.members) this.send(m, { t: 'end' });
    this.changed();
  }

  /** Commandes de l'invité qui joue l'équipe `owner` (les ordres sont vidés). */
  remote(owner: number): { buttons: Buttons; orders: Order[] } {
    const m = this.members.find((x) => x.owner === owner);
    if (!m) return { buttons: 0, orders: [] };
    const orders = m.orders;
    m.orders = [];
    return { buttons: m.buttons, orders };
  }

  /** Après chaque image : instantané à tous, et événements s'il y en a. */
  broadcast(match: Match): void {
    const snap = encodeSnapshot(match);
    for (const m of this.members) {
      m.link.envoieJeu(snap);
      if (match.events.length) this.send(m, { t: 'ev', evs: match.events });
    }
  }

  get guestCount(): number {
    return this.members.length;
  }

  close(): void {
    this.closed = true;
    for (const m of this.members) {
      this.send(m, { t: 'bye' });
      m.watch?.arrete();
      m.link.ferme();
    }
    this.dir.ferme();
  }
}
