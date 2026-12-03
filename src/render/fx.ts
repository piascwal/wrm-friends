/* Les effets : boule de feu, fumée, éclats de terre, étincelles, gerbes d'eau, chiffres des dégâts,
   onomatopées, traînée du lance-donuts, éclat du téléporteur, goélands du raid. */
import type { MatchAssets } from '../assets/match-assets';
import { weaponFx } from './fx-weapons';
import type { GameEvent } from '../sim/match/events';
import type { Match } from '../sim/match/match';
import type { Look } from './look';
import { TEAM_COLORS } from './look';
import { npcImg } from './icons';

type Kind = 'fire' | 'smoke' | 'chunk' | 'spark' | 'drop' | 'text' | 'ring' | 'flash' | 'line' | 'gull';

interface Part {
  k: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  text?: string;
  x1?: number;
  y1?: number;
}

export type NewPart = Partial<Part> & { k: Kind; x: number; y: number };

const WORDS = ['BOUM !', 'PAF !', 'BAM !', 'KABOUM !', 'POUF !', 'VLAN !'];

export class Fx {
  private parts: Part[] = [];

  constructor(
    private readonly look: Look,
    private readonly assets: MatchAssets,
  ) {}

  add(p: NewPart): void {
    if (this.parts.length > 900) return;
    this.parts.push({ vx: 0, vy: 0, life: 0, max: 40, size: 3, color: '#fff', ...p });
  }

  private boom(x: number, y: number, r: number): void {
    const s = this.look.soil;
    this.add({ k: 'flash', x, y, max: 8, size: r * 1.6, color: '#fff7d0' });
    this.add({ k: 'ring', x, y, max: 18, size: r, color: 'rgba(255,255,255,0.8)' });
    for (let i = 0; i < r * 0.8; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = Math.random() * r * 0.06;
      this.add({
        k: 'fire',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 0.4,
        max: 18 + Math.random() * 18,
        size: r * (0.2 + Math.random() * 0.25),
        color: Math.random() < 0.5 ? '#ffb02e' : '#ff6a1a',
      });
    }
    for (let i = 0; i < r * 0.35; i++) {
      this.add({
        k: 'smoke',
        x: x + (Math.random() - 0.5) * r,
        y: y + (Math.random() - 0.5) * r,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.3 - Math.random() * 0.5,
        max: 60 + Math.random() * 60,
        size: r * (0.25 + Math.random() * 0.3),
        color: 'rgba(70,64,60,0.5)',
      });
    }
    for (let i = 0; i < r * 0.5; i++) {
      const a = -Math.PI * Math.random();
      const v = 2 + Math.random() * 4;
      const k = 0.6 + Math.random() * 0.5;
      this.add({
        k: 'chunk',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        max: 50 + Math.random() * 30,
        size: 1.5 + Math.random() * 2.5,
        color: `rgb(${s.a[0] * k},${s.a[1] * k},${s.a[2] * k})`,
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      this.add({
        k: 'spark',
        x,
        y,
        vx: Math.cos(a) * 5,
        vy: Math.sin(a) * 5,
        max: 14,
        size: 1.5,
        color: '#fff3a0',
      });
    }
    if (r >= 30)
      this.add({
        k: 'text',
        x,
        y: y - r * 0.6,
        vy: -0.5,
        max: 50,
        size: 10 + r * 0.12,
        color: '#ffe14d',
        text: WORDS[Math.floor(Math.random() * WORDS.length)],
      });
  }

  private splash(x: number, y: number, big: boolean): void {
    const n = big ? 26 : 12;
    for (let i = 0; i < n; i++) {
      this.add({
        k: 'drop',
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: (Math.random() - 0.5) * 3,
        vy: -2 - Math.random() * (big ? 5 : 3),
        max: 50,
        size: 1.5 + Math.random() * 1.5,
        color: this.look.water.foam,
      });
    }
  }

  onEvent(ev: GameEvent, m: Match): void {
    if (ev.e === 'boom') this.boom(ev.x, ev.y, ev.r);
    else if (ev.e === 'splash') this.splash(ev.x, ev.y, ev.big);
    else if (ev.e === 'hurt' || ev.e === 'heal') {
      const c = m.world.charById(ev.id);
      const color = ev.e === 'heal' ? '#7dff7a' : TEAM_COLORS[c?.team ?? 0]!;
      this.add({
        k: 'text',
        x: ev.x,
        y: ev.y - 6,
        vy: -0.45,
        max: 80,
        size: 11,
        color,
        text: ev.e === 'heal' ? `+${ev.n}` : `-${ev.n}`,
      });
    } else if (ev.e === 'rope' || ev.e === 'beamray' || ev.e === 'zap' || ev.e === 'pulse') {
      weaponFx(ev, (p) => this.add(p));
    } else if (ev.e === 'shot') {
      this.add({ k: 'line', x: ev.x0, y: ev.y0, x1: ev.x1, y1: ev.y1, max: 12, size: 1.5, color: '#fff4c2' });
    } else if (ev.e === 'teleport') {
      for (const [x, y] of [
        [ev.x0, ev.y0],
        [ev.x1, ev.y1],
      ] as const) {
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          this.add({
            k: 'spark',
            x,
            y: y - 8,
            vx: Math.cos(a) * 1.5,
            vy: Math.sin(a) * 1.5,
            max: 30,
            size: 2,
            color: '#b9f3ff',
          });
        }
      }
    } else if (ev.e === 'raid') {
      for (let i = 0; i < 5; i++)
        this.add({
          k: 'gull',
          x: ev.x - ev.dir * (700 + i * 30),
          y: -150 - i * 14,
          vx: ev.dir * 6,
          max: 260,
          size: 26,
          color: '',
        });
    } else if (ev.e === 'jump') {
      const c = m.world.charById(ev.id);
      if (c)
        for (let i = 0; i < 4; i++)
          this.add({
            k: 'smoke',
            x: c.x,
            y: c.y + 5,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.2,
            max: 25,
            size: 3,
            color: 'rgba(230,225,215,0.6)',
          });
    }
  }

  update(wind: number): void {
    for (const p of this.parts) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.k === 'chunk' || p.k === 'drop') p.vy += 0.2;
      else if (p.k === 'smoke') {
        p.vx += wind * 0.01;
        p.size *= 1.008;
      } else if (p.k === 'fire') {
        p.vx *= 0.92;
        p.vy = p.vy * 0.92 - 0.03;
      } else if (p.k === 'spark') {
        p.vx *= 0.9;
        p.vy *= 0.9;
      }
    }
    this.parts = this.parts.filter((p) => p.life < p.max);
  }

  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.parts) {
      const t = p.life / p.max;
      g.globalAlpha = p.k === 'text' ? Math.min(1, (1 - t) * 2.5) : 1 - t;
      this.drawPart(g, p, t);
    }
    g.globalAlpha = 1;
  }

  private drawPart(g: CanvasRenderingContext2D, p: Part, t: number): void {
    switch (p.k) {
      case 'fire':
      case 'smoke':
      case 'flash':
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(
          p.x,
          p.y,
          p.k === 'flash' ? p.size * (0.6 + t) : p.size * (p.k === 'fire' ? 1 - t * 0.5 : 0.6 + t),
          0,
          Math.PI * 2,
        );
        g.fill();
        return;
      case 'ring':
        g.strokeStyle = p.color;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(p.x, p.y, p.size * (0.6 + t * 0.9), 0, Math.PI * 2);
        g.stroke();
        return;
      case 'line':
        g.strokeStyle = p.color;
        g.lineWidth = p.size;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x1!, p.y1!);
        g.stroke();
        return;
      case 'text':
        g.font = `${Math.round(p.size)}px Bungee, sans-serif`;
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = '#1a1010';
        g.strokeText(p.text!, p.x, p.y);
        g.fillStyle = p.color;
        g.fillText(p.text!, p.x, p.y);
        return;
      case 'gull': {
        const img = npcImg(this.assets, 'goeland');
        if (!img) return;
        const h = (p.size * img.height) / img.width;
        g.save();
        g.translate(p.x, p.y);
        if (p.vx < 0) g.scale(-1, 1);
        g.drawImage(img, -p.size / 2, -h / 2, p.size, h);
        g.restore();
        return;
      }
      default:
        g.fillStyle = p.color;
        g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
}
