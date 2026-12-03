/* L'ambiance qui flotte devant le décor (feuilles, flocons, sable, bruine, confettis, cendres),
   poussée par le vent. En coordonnées d'écran. */
import type { Look } from './look';

interface Flake {
  x: number;
  y: number;
  s: number;
  ph: number;
  c: string;
}

const CONFETTI = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff'];

export class Ambient {
  private flakes: Flake[] = [];

  constructor(private readonly look: Look) {
    for (let i = 0; i < 70; i++) {
      this.flakes.push({
        x: Math.random(),
        y: Math.random(),
        s: 0.5 + Math.random(),
        ph: Math.random() * 6,
        c: this.color(),
      });
    }
  }

  private color(): string {
    switch (this.look.ambient) {
      case 'feuilles':
        return Math.random() < 0.5 ? '#d9822b' : '#b5651d';
      case 'neige':
        return '#ffffff';
      case 'sable':
        return 'rgba(255,236,190,0.8)';
      case 'bruine':
        return 'rgba(220,230,240,0.55)';
      case 'cendres':
        return Math.random() < 0.3 ? '#ff8a3d' : 'rgba(80,70,70,0.8)';
      default:
        return CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!;
    }
  }

  draw(g: CanvasRenderingContext2D, vw: number, vh: number, wind: number, t: number, dt: number): void {
    const kind = this.look.ambient;
    const fall = kind === 'bruine' ? 0.9 : kind === 'neige' ? 0.12 : kind === 'cendres' ? -0.03 : 0.08;
    for (const f of this.flakes) {
      f.x += (wind * 0.18 + Math.sin(t + f.ph) * 0.02) * dt * f.s;
      f.y += fall * dt * f.s + (kind === 'cendres' ? -0.02 * dt : 0);
      if (f.y > 1.05) f.y -= 1.1;
      if (f.y < -0.05) f.y += 1.1;
      if (f.x > 1.05) f.x -= 1.1;
      if (f.x < -0.05) f.x += 1.1;
      const x = f.x * vw;
      const y = f.y * vh;
      g.fillStyle = f.c;
      if (kind === 'bruine') {
        g.fillRect(x, y, 1, 7 * f.s);
      } else if (kind === 'feuilles' || kind === 'confettis') {
        g.save();
        g.translate(x, y);
        g.rotate(t * 2 + f.ph);
        g.fillRect(-2.5 * f.s, -1.2 * f.s, 5 * f.s, 2.4 * f.s);
        g.restore();
      } else {
        g.beginPath();
        g.arc(x, y, 1.4 * f.s, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
}
