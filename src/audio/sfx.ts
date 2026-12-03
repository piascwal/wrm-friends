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

/** Les petits bruits nommés de la simulation. */
function named(name: string): void {
  if (name === 'mine') tone({ type: 'square', from: 1200, dur: 0.08, gain: 0.12 });
  else if (name === 'drill') hiss({ dur: 1.5, freq: 300, q: 4, gain: 0.18, type: 'bandpass' });
  else if (name === 'wind') hiss({ dur: 1.8, freq: 700, q: 0.7, gain: 0.2, type: 'bandpass' });
  else if (name === 'clang') {
    tone({ type: 'triangle', from: 220, dur: 0.7, gain: 0.3 });
    tone({ type: 'sine', from: 590, dur: 0.5, gain: 0.12 });
  } else if (name === 'slap') hiss({ dur: 0.08, freq: 2000, q: 1, gain: 0.35, type: 'bandpass' });
  else if (name === 'splat') tone({ type: 'sine', from: 300, to: 80, dur: 0.12, gain: 0.2 });
  else if (name === 'bubble') tone({ type: 'sine', from: 300, to: 900, dur: 0.2, gain: 0.12 });
  else if (name === 'pop') tone({ type: 'sine', from: 1200, to: 300, dur: 0.06, gain: 0.2 });
  else if (name === 'firework') hiss({ dur: 0.6, freq: 4000, to: 1500, q: 1, gain: 0.25, type: 'highpass' });
  else if (name === 'disco') tone({ type: 'square', from: 523, dur: 0.12, gain: 0.08 });
  else if (name === 'conch') tone({ type: 'sawtooth', from: 147, to: 165, dur: 1.4, gain: 0.15 });
  else if (name === 'gear') tone({ type: 'triangle', from: 400, to: 800, dur: 0.15, gain: 0.12 });
}

export const sfx = {
  event(ev: GameEvent): void {
    switch (ev.e) {
      case 'boom':
        return boom(ev.r);
      case 'fire':
        if (ev.weapon === 'donuts' || ev.weapon === 'bouchons')
          hiss({ dur: 0.12, freq: 2500, gain: 0.4, type: 'highpass' });
        else if (['uppercut', 'gifle'].includes(ev.weapon))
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
        return named(ev.name);
      case 'pulse':
        tone({ type: 'sine', from: 70, to: 40, dur: 0.5, gain: 0.6 });
        return;
      case 'zap':
        hiss({ dur: 0.35, freq: 3000, to: 400, q: 1, gain: 0.35, type: 'highpass' });
        tone({ type: 'sawtooth', from: 90, to: 40, dur: 0.4, gain: 0.25 });
        return;
      case 'rope':
        return hiss({ dur: 0.18, freq: 1200, to: 300, q: 3, gain: 0.2 });
      case 'beamray':
        return tone({ type: 'square', from: 900 + (ev.hue % 6) * 120, dur: 0.06, gain: 0.05 });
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
