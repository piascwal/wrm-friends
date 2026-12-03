/* Effets des armes inventées : lasso, rayons de la boule disco, éclairs du nuage, ondes de l'enceinte. */
import type { GameEvent } from '../sim/match/events';
import type { NewPart } from './fx';

export function weaponFx(ev: GameEvent, add: (p: NewPart) => void): void {
  if (ev.e === 'rope') {
    add({ k: 'line', x: ev.x0, y: ev.y0, x1: ev.x1, y1: ev.y1, max: 18, size: 1.6, color: '#c08a4a' });
  } else if (ev.e === 'beamray') {
    const color = `hsl(${ev.hue}, 95%, 65%)`;
    add({ k: 'line', x: ev.x0, y: ev.y0, x1: ev.x1, y1: ev.y1, max: 14, size: 2.2, color });
  } else if (ev.e === 'zap') {
    // éclair en zigzag : une suite de petits segments décalés
    const n = 9;
    let px = ev.x0;
    let py = ev.y0;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const x = ev.x0 + (ev.x1 - ev.x0) * t + (i < n ? (Math.random() - 0.5) * 18 : 0);
      const y = ev.y0 + (ev.y1 - ev.y0) * t;
      add({ k: 'line', x: px, y: py, x1: x, y1: y, max: 16, size: 3, color: '#fff7a8' });
      px = x;
      py = y;
    }
    add({ k: 'flash', x: ev.x1, y: ev.y1, max: 10, size: 14, color: 'rgba(255,250,200,0.8)' });
  } else if (ev.e === 'pulse') {
    for (let i = 0; i < 3; i++)
      add({ k: 'ring', x: ev.x, y: ev.y, max: 24 + i * 6, size: ev.r * (0.5 + i * 0.25), color: '#ff7ae0' });
  }
}
