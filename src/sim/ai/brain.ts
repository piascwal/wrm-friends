/* Le CPU pendant son tour : il réfléchit, choisit son arme et son tir, tourne, vise, charge et tire,
   puis s'éloigne. Il produit des boutons et des ordres, comme un joueur. */
import { BTN, type Buttons, type Order } from '../core/controls';
import type { Match } from '../match/match';
import { canUse } from '../match/teams';
import { weaponById } from '../weapons/catalog';
import type { Character } from '../world/types';
import { bestBallistic, refinePower, type Shot } from './aim';
import { specialShot } from './special';

type Step = 'think' | 'walk' | 'face' | 'aim' | 'fire' | 'retreat' | 'done';

export class Brain {
  private step: Step = 'think';
  private t = 0;
  private shot: Shot | null = null;
  private walked = false;
  private walkDir = 1;

  constructor(private readonly level: number) {}

  /** Une image : renvoie les boutons tenus et les ordres à passer. */
  tick(m: Match): { buttons: Buttons; orders: Order[] } {
    const me = m.current;
    const out = { buttons: 0, orders: [] as Order[] };
    if (!me || !m.controllable) return out;
    this.t++;
    if (m.phase === 'retreat') return { buttons: this.retreat(me), orders: [] };
    if (m.phase === 'remote') return { buttons: this.t % 150 === 0 ? BTN.fire : 0, orders: [] };
    if (m.phase !== 'play') return out;
    if (this.step === 'think' && this.t > 45) this.plan(m, me, out.orders);
    else if (this.step === 'walk') out.buttons = this.walk();
    else if (this.step === 'face') out.buttons = this.face(me);
    else if (this.step === 'aim') out.buttons = this.aim(me, m);
    else if (this.step === 'fire') out.buttons = this.fire(m);
    return out;
  }

  private plan(m: Match, me: Character, orders: Order[]): void {
    const camp = m.currentTeam.cfg.camp;
    const allies = (t: number) => m.teams[t]!.cfg.camp === camp;
    const team = m.currentTeam;
    const weapons = ['pile', 'bidon'].filter((id) => canUse(team, id, m.round));
    let shot = specialShot(m, me, allies, this.level);
    const ball = bestBallistic(m.world, me, allies, weapons);
    if (ball && (!shot || ball.score > shot.score)) shot = ball;
    if (!shot || shot.score < 8) {
      if (!this.walked) {
        this.walked = true;
        const enemy = m.world.living().find((c) => !allies(c.team));
        this.walkDir = enemy && enemy.x < me.x ? -1 : 1;
        this.step = 'walk';
        this.t = 0;
        return;
      }
      orders.push({ t: 'skip' });
      this.step = 'done';
      return;
    }
    // un CPU faible vise moins bien
    const err = (5 - this.level) * 0.035;
    shot.aim += (Math.random() - 0.5) * 2 * err;
    shot.power = Math.max(0.15, Math.min(1, shot.power + (Math.random() - 0.5) * 2 * err));
    this.shot = shot;
    orders.push({ t: 'weapon', id: shot.weapon }, { t: 'fuse', s: shot.fuse });
    if (shot.target) orders.push({ t: 'target', x: shot.target.x, y: shot.target.y });
    this.step = 'face';
    this.t = 0;
  }

  private walk(): Buttons {
    if (this.t > 100) {
      this.step = 'think';
      this.t = 40;
    }
    return this.walkDir < 0 ? BTN.left : BTN.right;
  }

  private face(me: Character): Buttons {
    const s = this.shot!;
    if (me.facing === s.facing) {
      this.step = 'aim';
      return 0;
    }
    return s.facing < 0 ? BTN.left : BTN.right;
  }

  private aim(me: Character, m: Match): Buttons {
    const d = this.shot!.aim - me.aim;
    if (Math.abs(d) < 0.025 || this.t > 200) {
      this.step = 'fire';
      this.t = 0;
      // les meilleurs CPU recalculent la puissance pour l'angle obtenu
      if (this.level >= 3) {
        const camp = m.currentTeam.cfg.camp;
        refinePower(m.world, me, this.shot!, (t) => m.teams[t]!.cfg.camp === camp);
        const err = (5 - this.level) * 0.03;
        this.shot!.power = Math.max(0.15, Math.min(1, this.shot!.power + (Math.random() - 0.5) * 2 * err));
      }
      return 0;
    }
    return d < 0 ? BTN.up : BTN.down;
  }

  private fire(m: Match): Buttons {
    const s = this.shot!;
    if (this.t < 10) return 0;
    if (!weaponById(s.weapon)?.charge) return this.t % 24 < 2 ? BTN.fire : 0;
    if (m.charging && m.power >= s.power - 0.005) {
      this.step = 'done';
      return 0;
    }
    return BTN.fire;
  }

  private retreat(me: Character): Buttons {
    const dir = this.shot ? -this.shot.facing : -me.facing;
    return this.t % 60 < 40 ? (dir < 0 ? BTN.left : BTN.right) : 0;
  }
}
