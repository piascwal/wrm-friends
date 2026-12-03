/* L'instantané envoyé par l'hôte à chaque image (canal de jeu, sans retransmission) : le tour, les
   potes, les projectiles et les objets. L'invité le recopie dans sa partie, qu'il ne simule pas. */
import type { Match, Phase } from '../sim/match/match';
import { WEAPONS } from '../sim/weapons/catalog';
import { PROJ_KINDS } from '../sim/weapons/kinds';
import type { CharState, ObjectKind } from '../sim/world/types';

const PHASES: Phase[] = ['intro', 'play', 'remote', 'retreat', 'settle', 'over'];
const STATES: CharState[] = ['stand', 'air', 'rope', 'jet', 'dead'];
const PROJ: readonly string[] = PROJ_KINDS;
const OBJ: ObjectKind[] = ['baril', 'mine', 'caisse', 'soin'];
const ACTS = ['', 'punch_heavy', 'uppercut', 'punch_light', 'crouch'];
const MAX = 4096;

class Writer {
  readonly v: DataView;
  o = 0;
  constructor(buf: ArrayBuffer) {
    this.v = new DataView(buf);
  }
  u8(n: number): void {
    this.v.setUint8(this.o++, Math.max(0, Math.min(255, Math.round(n))));
  }
  i8(n: number): void {
    this.v.setInt8(this.o++, Math.max(-128, Math.min(127, Math.round(n))));
  }
  u16(n: number): void {
    this.v.setUint16(this.o, Math.max(0, Math.min(65535, Math.round(n))));
    this.o += 2;
  }
  i16(n: number): void {
    this.v.setInt16(this.o, Math.max(-32768, Math.min(32767, Math.round(n))));
    this.o += 2;
  }
}

class Reader {
  o = 0;
  constructor(readonly v: DataView) {}
  u8 = () => this.v.getUint8(this.o++);
  i8 = () => this.v.getInt8(this.o++);
  u16 = (): number => {
    const n = this.v.getUint16(this.o);
    this.o += 2;
    return n;
  };
  i16 = (): number => {
    const n = this.v.getInt16(this.o);
    this.o += 2;
    return n;
  };
}

function writeTurn(w: Writer, m: Match): void {
  w.u16(m.world.frame & 0xffff);
  w.u8(PHASES.indexOf(m.phase));
  w.u8(m.team);
  w.u16(Math.max(0, m.charId));
  w.u16(Math.max(0, m.timer));
  w.u8(WEAPONS.findIndex((x) => x.id === m.weapon));
  w.u8(m.fuse);
  w.u8(m.power * 255);
  w.u8((m.charging ? 1 : 0) | (m.locked ? 2 : 0) | (m.target ? 4 : 0));
  w.i16((m.target?.x ?? 0) * 2);
  w.i16((m.target?.y ?? 0) * 2);
  w.i8(m.world.wind * 100);
  w.i16(m.world.seaY);
  w.u8(m.round);
  w.u16(m.turns);
  w.i8(m.winner);
  for (const def of WEAPONS) w.i8(m.currentTeam.ammo[def.id] ?? 0);
  for (const t of m.teams) w.u8(t.surrendered ? 1 : 0);
}

function readTurn(r: Reader, m: Match): void {
  m.world.frame = r.u16();
  m.phase = PHASES[r.u8()] ?? 'settle';
  m.team = Math.min(m.teams.length - 1, r.u8());
  m.charId = r.u16();
  m.timer = r.u16();
  m.weapon = WEAPONS[r.u8()]?.id ?? 'pile';
  m.fuse = r.u8();
  m.power = r.u8() / 255;
  const f = r.u8();
  m.charging = (f & 1) !== 0;
  m.locked = (f & 2) !== 0;
  const tx = r.i16() / 2;
  const ty = r.i16() / 2;
  m.target = f & 4 ? { x: tx, y: ty } : null;
  m.world.wind = r.i8() / 100;
  m.world.seaY = r.i16();
  m.round = r.u8();
  m.turns = r.u16();
  m.winner = r.i8();
  for (const def of WEAPONS) m.currentTeam.ammo[def.id] = r.i8();
  for (const t of m.teams) t.surrendered = r.u8() === 1;
}

function writeChars(w: Writer, m: Match): void {
  w.u8(m.world.chars.length);
  for (const c of m.world.chars) {
    w.u16(c.id);
    w.i16(c.x * 4);
    w.i16(c.y * 4);
    w.i8(c.vx * 10);
    w.i8(c.vy * 10);
    w.u16(c.hp);
    w.u8(STATES.indexOf(c.state));
    w.u8(
      (c.alive ? 1 : 0) |
        (c.drowned ? 2 : 0) |
        (c.knocked ? 4 : 0) |
        (c.facing > 0 ? 8 : 0) |
        (c.rope ? 16 : 0) |
        (c.gear === 'parapluie' ? 32 : c.gear === 'helium' ? 64 : 0),
    );
    w.i8(c.aim * 80);
    w.u8((Math.floor(c.walkPhase / 5) % 2) | (Math.min(c.flip, 127) << 1));
    w.u8(c.moved);
    w.u8(c.hurt);
    w.u8(ACTS.indexOf(c.act) + (c.actT > 0 ? 0 : 0));
    w.u8(c.actT);
    w.i16((c.rope?.ax ?? 0) * 2);
    w.i16((c.rope?.ay ?? 0) * 2);
  }
}

function readChars(r: Reader, m: Match): void {
  const n = r.u8();
  for (let i = 0; i < n; i++) {
    const c = m.world.charById(r.u16());
    const x = r.i16() / 4;
    const y = r.i16() / 4;
    const vx = r.i8() / 10;
    const vy = r.i8() / 10;
    const hp = r.u16();
    const state = STATES[r.u8()] ?? 'stand';
    const f = r.u8();
    const aim = r.i8() / 80;
    const walk = r.u8();
    const moved = r.u8();
    const hurt = r.u8();
    const act = ACTS[r.u8()] ?? '';
    const actT = r.u8();
    const ax = r.i16() / 2;
    const ay = r.i16() / 2;
    if (!c) continue;
    Object.assign(c, { x, y, vx, vy, hp, state, aim, moved, hurt, act, actT });
    c.walkPhase = (walk & 1) * 5;
    c.flip = walk >> 1;
    c.alive = (f & 1) !== 0;
    c.drowned = (f & 2) !== 0;
    c.knocked = (f & 4) !== 0;
    c.facing = f & 8 ? 1 : -1;
    c.rope = f & 16 ? { ax, ay, len: 0 } : null;
    c.gear = f & 32 ? 'parapluie' : f & 64 ? 'helium' : '';
  }
}

export function encodeSnapshot(m: Match): ArrayBuffer {
  const buf = new ArrayBuffer(MAX);
  const w = new Writer(buf);
  writeTurn(w, m);
  writeChars(w, m);
  const projs = m.world.projs.slice(0, 60);
  w.u8(projs.length);
  for (const p of projs) {
    w.u8(PROJ.indexOf(p.kind));
    w.i16(p.x * 2);
    w.i16(p.y * 2);
    w.i8(Math.atan2(Math.sin(p.angle), Math.cos(p.angle)) * 40);
    w.u8(p.fuse > 0 ? Math.ceil(p.fuse / 60) : 0);
    w.u8((p.vx < 0 ? 1 : 0) | (p.tx < 0 ? 2 : 0) | (p.rest ? 4 : 0));
    w.u16(Math.max(0, p.owner));
  }
  const objs = m.world.objs.slice(0, 80);
  w.u8(objs.length);
  for (const o of objs) {
    w.u8(OBJ.indexOf(o.kind));
    w.i16(o.x * 2);
    w.i16(o.y * 2);
    w.u8((o.chute ? 1 : 0) | (o.triggered ? 2 : 0) | (o.timer > 0 ? 4 : 0));
  }
  return buf.slice(0, w.o);
}

/** Recopie l'instantané dans la partie de l'invité ; false s'il est illisible. */
export function applySnapshot(m: Match, data: ArrayBuffer): boolean {
  try {
    const r = new Reader(new DataView(data));
    readTurn(r, m);
    readChars(r, m);
    const np = r.u8();
    m.world.projs = [];
    for (let i = 0; i < np; i++) {
      const kind = PROJ[r.u8()] ?? 'pile';
      const x = r.i16() / 2;
      const y = r.i16() / 2;
      const angle = r.i8() / 40;
      const fuse = r.u8() * 60;
      const f = r.u8();
      const owner = r.u16();
      m.world.projs.push({
        id: i,
        kind,
        x,
        y,
        vx: f & 1 ? -1 : 1,
        vy: 0,
        r: 3,
        age: 0,
        fuse,
        bounces: 0,
        owner,
        tx: f & 2 ? -1 : 1,
        ty: 0,
        angle,
        rest: f & 4 ? 1 : 0,
        done: false,
      });
    }
    const no = r.u8();
    m.world.objs = [];
    for (let i = 0; i < no; i++) {
      const kind = OBJ[r.u8()] ?? 'baril';
      const x = r.i16() / 2;
      const y = r.i16() / 2;
      const f = r.u8();
      m.world.objs.push({
        id: i,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        r: 7,
        resting: true,
        hp: 1,
        timer: f & 4 ? 1 : 0,
        triggered: (f & 2) !== 0,
        content: '',
        alive: true,
        chute: (f & 1) !== 0,
      });
    }
    return true;
  } catch {
    return false;
  }
}
