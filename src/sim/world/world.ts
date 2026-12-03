/* Le monde d'une partie : terrain, personnages, projectiles, objets posés, vent et eau. */
import { Rng } from '../core/rng';
import type { EventSink, GameEvent } from '../match/events';
import type { Terrain } from '../terrain/terrain';
import type { Character, ObjectKind, Projectile, WorldObject } from './types';

export class World {
  chars: Character[] = [];
  projs: Projectile[] = [];
  objs: WorldObject[] = [];
  /** vent : poussée horizontale de -1 à 1 */
  wind = 0;
  seaY: number;
  frame = 0;
  events: GameEvent[] = [];
  readonly rng: Rng;
  private nextId = 1;
  readonly emit: EventSink = (ev) => this.events.push(ev);

  constructor(
    readonly terrain: Terrain,
    seaY: number,
    seed: number,
  ) {
    this.seaY = seaY;
    this.rng = new Rng(seed ^ 0x9e3779b9);
  }

  id(): number {
    return this.nextId++;
  }

  addProjectile(p: Partial<Projectile> & { kind: string; x: number; y: number }): Projectile {
    const proj: Projectile = {
      id: this.id(),
      vx: 0,
      vy: 0,
      r: 3,
      age: 0,
      fuse: -1,
      bounces: 0,
      owner: -1,
      tx: 0,
      ty: 0,
      angle: 0,
      rest: 0,
      done: false,
      ...p,
    };
    this.projs.push(proj);
    return proj;
  }

  addObject(kind: ObjectKind, x: number, y: number, extra: Partial<WorldObject> = {}): WorldObject {
    const o: WorldObject = {
      id: this.id(),
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      r: kind === 'mine' ? 5 : 7,
      resting: false,
      hp: kind === 'baril' ? 1 : 30,
      timer: 0,
      triggered: false,
      content: '',
      alive: true,
      chute: false,
      ...extra,
    };
    this.objs.push(o);
    return o;
  }

  charById(id: number): Character | undefined {
    return this.chars.find((c) => c.id === id);
  }

  /** Personnages encore en jeu et debout (ni morts, ni noyés). */
  living(): Character[] {
    return this.chars.filter((c) => c.alive && c.state !== 'dead');
  }
}
