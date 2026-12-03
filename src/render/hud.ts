/* L'interface dessinée sur l'écran : minuterie du tour, vent, barres de vie des équipes, arme choisie
   et messages (à qui le tour, caisses, mort subite). */
import type { MatchAssets } from '../assets/match-assets';
import type { Match } from '../sim/match/match';
import { teamHp } from '../sim/match/teams';
import { weaponById } from '../sim/weapons/catalog';
import { TEAM_COLORS } from './look';
import { drawWeaponArt } from './drawn';
import { weaponImg } from './icons';

interface Banner {
  text: string;
  color: string;
  life: number;
}

function box(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export class Hud {
  private banners: Banner[] = [];
  private maxHp: number[] = [];

  say(text: string, color = '#ffffff'): void {
    this.banners = this.banners.filter((b) => b.text !== text);
    this.banners.push({ text, color, life: 150 });
    if (this.banners.length > 3) this.banners.shift();
  }

  draw(
    g: CanvasRenderingContext2D,
    m: Match,
    a: MatchAssets,
    vw: number,
    safeTop: number,
    scale: number,
  ): void {
    g.save();
    g.scale(scale, scale);
    const w = vw / scale;
    const top = safeTop / scale + 6;
    this.timer(g, m, w / 2, top);
    this.wind(g, m.world.wind, w - 8, top);
    this.teams(g, m, 8, top);
    this.weapon(g, m, a, 8, top + 16 + m.teams.length * 13);
    // écran étroit (portrait) : les messages passent sous les panneaux du haut
    const narrow = w < 470;
    this.drawBanners(g, w / 2, narrow ? top + 46 + m.teams.length * 13 + 30 : top + 46);
    g.restore();
  }

  private timer(g: CanvasRenderingContext2D, m: Match, cx: number, y: number): void {
    const color = TEAM_COLORS[m.team]!;
    const secs = Math.max(0, Math.ceil(m.timer / 60));
    const text = m.phase === 'play' || m.phase === 'retreat' ? String(secs) : m.phase === 'remote' ? '…' : '';
    box(g, cx - 24, y, 48, 34, 9);
    g.fillStyle = 'rgba(12,12,24,0.72)';
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = color;
    g.stroke();
    g.font = '20px Bungee, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = m.phase === 'retreat' ? '#9fe3ff' : secs <= 5 && m.phase === 'play' ? '#ff5148' : '#fff';
    g.fillText(text, cx, y + 18);
  }

  private wind(g: CanvasRenderingContext2D, wind: number, right: number, y: number): void {
    const w = 96;
    const x = right - w;
    box(g, x, y, w, 20, 6);
    g.fillStyle = 'rgba(12,12,24,0.72)';
    g.fill();
    const mid = x + w / 2;
    const len = (Math.abs(wind) * (w / 2 - 6)) | 0;
    const grad = g.createLinearGradient(mid, 0, mid + Math.sign(wind) * (w / 2), 0);
    grad.addColorStop(0, wind < 0 ? '#5ab0ff' : '#ff6a4d');
    grad.addColorStop(1, wind < 0 ? '#c9e6ff' : '#ffd1c4');
    g.fillStyle = grad;
    g.fillRect(wind < 0 ? mid - len : mid, y + 5, len, 10);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(mid - 0.5, y + 3, 1, 14);
    g.font = '8px "Pixelify Sans", sans-serif';
    g.textAlign = 'right';
    g.fillStyle = '#fff';
    g.fillText('VENT', x - 4, y + 11);
  }

  private teams(g: CanvasRenderingContext2D, m: Match, x: number, y: number): void {
    m.teams.forEach((t, i) => {
      const hp = teamHp(m.world, i);
      this.maxHp[i] = Math.max(this.maxHp[i] ?? 0, hp, 1);
      const yy = y + i * 13;
      g.fillStyle = 'rgba(12,12,24,0.6)';
      g.fillRect(x, yy, 112, 11);
      g.fillStyle = TEAM_COLORS[t.cfg.color] ?? '#fff';
      g.fillRect(x + 1, yy + 1, (110 * hp) / this.maxHp[i]!, 9);
      g.font = '8px "Pixelify Sans", sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(`${t.cfg.name}  ${hp}`, x + 3, yy + 6);
      if (i === m.team) {
        g.fillStyle = '#fff';
        g.fillRect(x + 114, yy + 3, 4, 5);
      }
    });
  }

  private weapon(g: CanvasRenderingContext2D, m: Match, a: MatchAssets, x: number, y: number): void {
    const def = weaponById(m.weapon);
    if (!def || m.phase === 'over') return;
    const n = m.currentTeam.ammo[def.id] ?? 0;
    box(g, x, y, 112, 24, 6);
    g.fillStyle = 'rgba(12,12,24,0.6)';
    g.fill();
    const img = weaponImg(a, def.id, m.current?.charId);
    if (img) {
      const s = 18 / Math.max(img.width, img.height);
      g.drawImage(
        img,
        x + 3 + (18 - img.width * s) / 2,
        y + 3 + (18 - img.height * s) / 2,
        img.width * s,
        img.height * s,
      );
    } else if (def.icon.draw) drawWeaponArt(g, def.icon.draw, x + 12, y + 12, 17);
    g.font = '9px "Pixelify Sans", sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    const extra = [n < 0 ? '' : `x${n}`, def.fuse ? `${m.fuse} s` : ''].filter(Boolean).join(' · ');
    g.fillText(def.name, x + 25, y + 8);
    g.fillStyle = '#ffd86b';
    g.fillText(extra, x + 25, y + 18);
  }

  private drawBanners(g: CanvasRenderingContext2D, cx: number, y: number): void {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    this.banners.forEach((b, i) => {
      b.life--;
      g.globalAlpha = Math.min(1, b.life / 30);
      g.font = '12px Bungee, sans-serif';
      const w = g.measureText(b.text).width + 20;
      box(g, cx - w / 2, y + i * 24, w, 20, 8);
      g.fillStyle = 'rgba(12,12,24,0.7)';
      g.fill();
      g.fillStyle = b.color;
      g.fillText(b.text, cx, y + i * 24 + 11);
    });
    g.globalAlpha = 1;
    this.banners = this.banners.filter((b) => b.life > 0);
  }
}
