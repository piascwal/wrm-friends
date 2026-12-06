/* Une partie : le monde, les équipes et le déroulement des tours. Une image à la fois (60 par seconde),
   avec les boutons du joueur dont c'est le tour et ses ordres (arme, minuterie, cible). */
import { BTN, has, type Buttons, type Order } from '../core/controls';
import { weaponById } from '../weapons/catalog';
import { REMOTE_KINDS } from '../weapons/kinds';
import { detonate } from '../weapons/walkers';
import { releaseRope, updateJet, updateRope } from '../weapons/movers';
import { updateProjectiles } from '../weapons/projectiles';
import { updateCharacter, type CharInput } from '../world/character';
import { updateObjects } from '../world/objects';
import type { Character, WorldObject } from '../world/types';
import type { World } from '../world/world';
import type { MatchConfig } from './config';
import type { GameEvent } from './events';
import type { Decor } from './setup';
import { buildLevel } from './setup';
import { canUse, newTeam, type TeamState } from './teams';
import { tryFire } from './shoot';
import { beginTurn, settleStep } from './turn';

export type Phase = 'intro' | 'play' | 'remote' | 'retreat' | 'settle' | 'over';

export const RETREAT = 5 * 60;

export class Match {
  readonly world: World;
  readonly decor: Decor[];
  readonly teams: TeamState[];
  phase: Phase = 'intro';
  /** images restantes de la phase (tour, repli) */
  timer = 0;
  team = 0;
  charId = -1;
  weapon = 'pile';
  fuse = 3;
  power = 0;
  charging = false;
  target: { x: number; y: number } | null = null;
  shotsLeft = 1;
  /** une arme à plusieurs coups a servi : on ne change plus d'arme */
  locked = false;
  round = 0;
  turns = 0;
  hpAtStart = 0;
  settleT = 0;
  /** camp gagnant (-1 : égalité) une fois la partie finie */
  winner = -1;
  private prev: Buttons = 0;
  /** événements de la dernière image */
  events: GameEvent[] = [];

  constructor(readonly config: MatchConfig) {
    const level = buildLevel(config);
    this.world = level.world;
    this.decor = level.decor;
    this.teams = config.teams.map((t, i) =>
      newTeam(
        t,
        this.world.chars.filter((c) => c.team === i).map((c) => c.id),
      ),
    );
    this.team = this.world.rng.int(0, this.teams.length - 1);
    this.team = (this.team + this.teams.length - 1) % this.teams.length;
    beginTurn(this);
  }

  get current(): Character | undefined {
    return this.world.charById(this.charId);
  }

  get currentTeam(): TeamState {
    return this.teams[this.team]!;
  }

  /** Le joueur peut-il agir (bouger, viser) ? */
  get controllable(): boolean {
    const c = this.current;
    const ph = this.phase === 'play' || this.phase === 'retreat' || this.phase === 'remote';
    return ph && !!c && c.alive && c.state !== 'dead' && !c.knocked;
  }

  order(o: Order): void {
    const team = this.currentTeam;
    if (this.phase !== 'play' && this.phase !== 'intro') return;
    if (o.t === 'weapon') {
      if (this.locked || this.charging || !canUse(team, o.id, this.round)) return;
      this.weapon = o.id;
      this.target = null;
      this.power = 0;
    } else if (o.t === 'fuse') this.fuse = o.s;
    else if (o.t === 'target') {
      const w = this.world.terrain;
      if (o.x < 0 || o.x > w.w || o.y < -200 || o.y > w.h) return;
      this.target = { x: o.x, y: o.y };
    } else if (o.t === 'skip') this.endTurnNow();
    else if (o.t === 'surrender') {
      team.surrendered = true;
      for (const c of this.world.chars) if (c.team === this.team && c.alive) c.hp = 0;
      this.endTurnNow();
    }
  }

  endTurnNow(): void {
    const c = this.current;
    if (c?.state === 'rope') releaseRope(c);
    this.charging = false;
    this.phase = 'settle';
    this.settleT = 0;
  }

  step(buttons: Buttons): void {
    const w = this.world;
    w.events = [];
    w.frame++;
    const pressed = buttons & ~this.prev;
    this.prev = buttons;
    const active = this.controllable ? { held: buttons, pressed } : null;
    if (this.phase === 'intro') {
      if (++this.settleT > 50 || (buttons && this.settleT > 10)) this.phase = 'play';
    } else if (this.phase === 'play' || this.phase === 'retreat' || this.phase === 'remote') {
      this.playStep(active);
    }
    this.updateWorld(active);
    if (this.phase === 'settle') settleStep(this);
    this.events = w.events;
  }

  private playStep(inp: CharInput | null): void {
    const c = this.current;
    if (this.phase !== 'remote' && --this.timer <= 0) {
      this.endTurnNow();
      return;
    }
    if (!c || !c.alive || c.state === 'dead' || c.hp < this.hpAtStart) {
      this.endTurnNow();
      return;
    }
    if (this.phase === 'remote') {
      const pet = this.world.projs.find((p) => REMOTE_KINDS.includes(p.kind));
      if (!pet) this.startRetreat();
      else if (inp && has(inp.pressed, BTN.fire)) detonate(this.world, pet);
      else if (inp && pet.kind === 'drone') {
        const b = inp.held;
        pet.ty =
          (has(b, BTN.left) ? 1 : 0) |
          (has(b, BTN.right) ? 2 : 0) |
          (has(b, BTN.up) ? 8 : 0) |
          (has(b, BTN.down) ? 16 : 0);
      } else if (inp) {
        // voiture : gauche, droite, et saut (haut ou bouton de saut)
        const hop = has(inp.pressed, BTN.up) || has(inp.pressed, BTN.jump) ? 4 : 0;
        pet.ty = (has(inp.held, BTN.left) ? 1 : 0) | (has(inp.held, BTN.right) ? 2 : 0) | hop;
      }
      return;
    }
    if (this.phase === 'play' && inp) tryFire(this, c, inp);
  }

  startRetreat(): void {
    this.phase = 'retreat';
    this.timer = RETREAT;
  }

  private updateWorld(active: CharInput | null): void {
    const w = this.world;
    for (const ch of w.chars) {
      const inp = ch.id === this.charId && this.phase !== 'remote' ? active : null;
      if (ch.state === 'rope') updateRope(w, ch, inp);
      else if (ch.state === 'jet') updateJet(w, ch, inp);
      else updateCharacter(ch, w.terrain, ch.state === 'dead' ? null : inp, w.emit);
      if (ch.alive && ch.y > w.seaY + 4) {
        ch.alive = false;
        ch.drowned = true;
        ch.hp = 0;
        ch.rope = null;
        w.emit({ e: 'splash', x: ch.x, y: w.seaY, big: true });
      }
    }
    updateProjectiles(w);
    updateObjects(w, (c, o) => this.pickup(c, o));
  }

  private pickup(c: Character, o: WorldObject): void {
    if (o.kind === 'soin') {
      c.hp += 25;
      this.world.emit({ e: 'heal', id: c.id, n: 25, x: c.x, y: c.y - 20 });
      this.world.emit({ e: 'pickup', id: c.id, what: 'soin', x: o.x, y: o.y });
      return;
    }
    const team = this.teams[c.team]!;
    const n = team.ammo[o.content] ?? 0;
    if (n >= 0) team.ammo[o.content] = n + 1;
    this.world.emit({ e: 'pickup', id: c.id, what: o.content, x: o.x, y: o.y });
    const def = weaponById(o.content);
    if (def) this.world.emit({ e: 'say', text: `${c.name} trouve : ${def.name}` });
  }
}
