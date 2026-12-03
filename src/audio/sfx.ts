/* Les sons du jeu, synthétisés : explosions, tirs, rebonds, sauts, plouf, ramassage, tour qui
   commence, mine qui bipe, téléporteur, goélands. */
import type { GameEvent } from '../sim/match/events';
import { hiss, tone } from './synth';

function boom(r: number): void {
  const big = Math.min(1, r / 70);
  hiss({ dur: 0.5 + big * 0.7, freq: 900, to: 60, q: 0.7, gain: 0.35 + big * 0.35, type: 'lowpass' });
  tone({ type: 'sine', from: 120, to: 35, dur: 0.4 + big * 0.5, gain: 0.5 });
}

let lastBounce = 0;

export const sfx = {
  event(ev: GameEvent): void {
    switch (ev.e) {
      case 'boom':
        return boom(ev.r);
      case 'fire':
        if (ev.weapon === 'donuts') hiss({ dur: 0.12, freq: 2500, gain: 0.4, type: 'highpass' });
        else if (ev.weapon === 'uppercut' || ev.weapon === 'dauphin')
          tone({ type: 'square', from: 300, to: 90, dur: 0.12, gain: 0.2 });
        else hiss({ dur: 0.25, freq: 600, to: 2400, q: 2, gain: 0.25 });
        return;
      case 'bounce': {
        const now = performance.now();
        if (now - lastBounce < 60) return;
        lastBounce = now;
        tone({
          type: 'triangle',
          from: 260 + ev.v * 20,
          to: 120,
          dur: 0.07,
          gain: Math.min(0.25, ev.v * 0.04),
        });
        return;
      }
      case 'jump':
        return tone({ type: 'square', from: 220, to: 520, dur: 0.12, gain: 0.08 });
      case 'splash':
        hiss({ dur: ev.big ? 0.7 : 0.35, freq: 1400, to: 300, q: 0.8, gain: ev.big ? 0.35 : 0.2 });
        return;
      case 'pickup':
        tone({ type: 'triangle', from: 660, dur: 0.1, gain: 0.2 });
        tone({ type: 'triangle', from: 990, dur: 0.18, gain: 0.2, delay: 0.09 });
        return;
      case 'turn':
        tone({ type: 'sine', from: 523, dur: 0.15, gain: 0.18 });
        tone({ type: 'sine', from: 784, dur: 0.25, gain: 0.18, delay: 0.12 });
        return;
      case 'hurt':
        return tone({ type: 'sawtooth', from: 400, to: 150, dur: 0.15, gain: 0.08 });
      case 'teleport':
        return tone({ type: 'sine', from: 300, to: 1800, dur: 0.35, gain: 0.15 });
      case 'death':
        tone({ type: 'triangle', from: 392, to: 196, dur: 0.6, gain: 0.15 });
        return;
      case 'sound':
        if (ev.name === 'mine') tone({ type: 'square', from: 1200, dur: 0.08, gain: 0.12 });
        return;
      case 'raid':
        tone({ type: 'sawtooth', from: 1400, to: 900, dur: 0.2, gain: 0.08 });
        tone({ type: 'sawtooth', from: 1300, to: 800, dur: 0.2, gain: 0.08, delay: 0.25 });
        return;
    }
  },
  /** Petit clic des menus. */
  click(): void {
    tone({ type: 'triangle', from: 700, dur: 0.05, gain: 0.08 });
  },
};
