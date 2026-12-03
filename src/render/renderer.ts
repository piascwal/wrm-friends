/* Le rendu d'une partie : fond et paysage, eau de derrière, terrain, objets, potes, projectiles,
   effets, eau de devant, étiquettes et viseur, puis l'interface. Le rendu lit la partie sans la
   modifier ; les événements de chaque image creusent le terrain affiché et lancent les effets. */
import type { MatchAssets } from '../assets/match-assets';
import type { GameEvent } from '../sim/match/events';
import type { Match } from '../sim/match/match';
import { drawChars, drawObjects, drawRopes } from './actors';
import { drawProjectiles } from './projectile-view';
import { Ambient } from './ambient';
import { Backdrop } from './backdrop';
import { Camera } from './camera';
import { Fx } from './fx';
import { Hud } from './hud';
import { LOOKS, TEAM_COLORS, type Look } from './look';
import { drawAim, drawLabels } from './overlay';
import { TerrainView } from './terrain-view';
import { drawWaterBack, drawWaterFront } from './water';

export class Renderer {
  readonly cam: Camera;
  readonly hud = new Hud();
  private readonly look: Look;
  private readonly terrain: TerrainView;
  private readonly backdrop: Backdrop;
  private readonly fx: Fx;
  private readonly ambient: Ambient;
  private readonly g: CanvasRenderingContext2D;
  private dpr = 1;
  private t = 0;
  /** images de tremblement restantes (caisson de basses) */
  private shake = 0;
  /** dernier impact à montrer, et pendant combien d'images encore */
  private focus = { x: 0, y: 0 };
  private hold = 0;
  safeTop = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly m: Match,
    private readonly assets: MatchAssets,
    stamp: boolean,
  ) {
    const cfg = m.config;
    this.look = LOOKS[cfg.theme];
    const t = m.world.terrain;
    this.terrain = new TerrainView(t, m.decor, this.look, cfg.theme, cfg.seed, assets, stamp);
    this.backdrop = new Backdrop(this.look, t.w, t.h, cfg.seed, assets.props);
    this.fx = new Fx(this.look, assets);
    this.ambient = new Ambient(this.look);
    this.cam = new Camera(t.w, t.h);
    this.g = canvas.getContext('2d')!;
    this.resize();
    const c = m.current;
    if (c) {
      this.cam.x = c.x;
      this.cam.y = c.y;
    }
  }

  resize(): void {
    // le canvas occupe toute la fenêtre (il peut être encore caché au premier appel)
    const w = Math.max(1, innerWidth);
    const h = Math.max(1, innerHeight);
    // au-delà de 2, le téléphone chauffe pour rien
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.cam.resize(w, h);
  }

  /** Les événements d'une image de simulation. */
  events(evs: GameEvent[]): void {
    for (const ev of evs) {
      if (ev.e === 'boom' && ev.carve) this.terrain.carve(ev.x, ev.y, ev.r);
      else if (ev.e === 'dig') this.terrain.carve(ev.x, ev.y, ev.r);
      else if (ev.e === 'pulse') this.shake = Math.max(this.shake, 18);
      if (ev.e === 'boom' || ev.e === 'zap')
        this.showImpact(ev.e === 'boom' ? ev.x : ev.x1, ev.e === 'boom' ? ev.y : ev.y1, 100);
      else if (ev.e === 'hurt') this.showImpact(ev.x, ev.y, 90);
      else if (ev.e === 'say') this.hud.say(ev.text);
      else if (ev.e === 'turn') {
        const c = this.m.world.charById(ev.char);
        if (c) this.hud.say(`À ${c.name} de jouer !`, TEAM_COLORS[ev.team]);
        this.hold = Math.min(this.hold, 40);
        this.cam.release();
      } else if (ev.e === 'fire') this.cam.release();
      this.fx.onEvent(ev, this.m);
    }
  }

  /** Garde la caméra un moment sur un impact, le temps de voir les dégâts. */
  private showImpact(x: number, y: number, frames: number): void {
    this.focus = { x, y };
    this.hold = Math.max(this.hold, frames);
  }

  /** La caméra suit le projectile le plus récent, puis reste sur l'impact, puis revient au pote qui joue. */
  private followAction(steps: number): void {
    const m = this.m;
    const p = m.world.projs[m.world.projs.length - 1];
    const c = m.current;
    const falling = m.world.chars.find((ch) => ch.alive && ch.knocked && Math.hypot(ch.vx, ch.vy) > 2);
    if (p && p.y > -150) this.cam.follow(p.x, p.y, 0.08);
    else if (falling) this.cam.follow(falling.x, falling.y, 0.06);
    else if (this.hold > 0) {
      this.hold -= steps;
      this.cam.follow(this.focus.x, this.focus.y, 0.06);
    } else if (c && c.alive) this.cam.follow(c.x, c.y - 20, 0.06);
  }

  /** Une image d'affichage ; `steps` : images de simulation écoulées depuis la précédente. */
  draw(dt: number, steps: number): void {
    const m = this.m;
    const g = this.g;
    this.t += dt;
    for (let i = 0; i < steps; i++) this.fx.update(m.world.wind);
    this.followAction(steps);
    const cam = this.cam;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    this.backdrop.draw(g, cam, m.world.seaY, m.world.wind, this.t, dt);
    g.save();
    g.translate(cam.vw / 2, cam.vh / 2);
    g.scale(cam.zoom, cam.zoom);
    g.translate(-cam.x, -cam.y);
    if (this.shake > 0) {
      this.shake -= steps;
      const k = Math.min(1, this.shake / 30) * 4;
      g.translate(Math.sin(this.t * 61) * k, Math.cos(this.t * 47) * k);
    }
    drawWaterBack(g, cam, this.look, m.world.seaY, this.t);
    g.drawImage(this.terrain.canvas, 0, 0);
    drawObjects(g, m, this.assets);
    drawRopes(g, m);
    drawChars(g, m, this.assets);
    drawProjectiles(g, m, this.assets);
    this.fx.draw(g);
    drawWaterFront(g, cam, this.look, m.world.seaY, this.t);
    drawLabels(g, m, cam.zoom);
    drawAim(g, m, this.t);
    g.restore();
    this.ambient.draw(g, cam.vw, cam.vh, m.world.wind, this.t, dt);
    const scale = Math.max(1, Math.min(1.8, Math.min(cam.vw, cam.vh) / 330));
    this.hud.draw(g, m, this.assets, cam.vw, this.safeTop, scale);
  }
}
