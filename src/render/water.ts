/* L'eau (ou la lave) en bas de la carte : une rangée de vagues derrière le terrain, une devant,
   animées ; la lave luit et fait des bulles. */
import type { Camera } from './camera';
import type { Look } from './look';

function band(
  g: CanvasRenderingContext2D,
  cam: Camera,
  y0: number,
  t: number,
  phase: number,
  amp: number,
  fill: string | CanvasGradient,
): void {
  const left = cam.toWorld(0, 0).x - 20;
  const right = cam.toWorld(cam.vw, 0).x + 20;
  const bottom = cam.toWorld(0, cam.vh).y + 20;
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(left, bottom);
  const step = Math.max(4, 6 / cam.zoom);
  for (let x = left; x <= right; x += step) {
    g.lineTo(
      x,
      y0 + Math.sin(x * 0.035 + t * 1.8 + phase) * amp + Math.sin(x * 0.011 - t * 0.9 + phase) * amp * 0.8,
    );
  }
  g.lineTo(right, bottom);
  g.fill();
}

export function drawWaterBack(
  g: CanvasRenderingContext2D,
  cam: Camera,
  look: Look,
  seaY: number,
  t: number,
): void {
  const grad = g.createLinearGradient(0, seaY - 10, 0, seaY + 80);
  grad.addColorStop(0, look.water.top);
  grad.addColorStop(1, look.water.deep);
  g.globalAlpha = 0.9;
  band(g, cam, seaY - 9, t, 1.3, 3, grad);
  g.globalAlpha = 1;
}

export function drawWaterFront(
  g: CanvasRenderingContext2D,
  cam: Camera,
  look: Look,
  seaY: number,
  t: number,
): void {
  const w = look.water;
  if (w.lava) {
    const glow = g.createLinearGradient(0, seaY - 60, 0, seaY);
    glow.addColorStop(0, 'rgba(255,120,30,0)');
    glow.addColorStop(1, 'rgba(255,120,30,0.35)');
    g.fillStyle = glow;
    const l = cam.toWorld(0, 0).x;
    g.fillRect(l, seaY - 60, cam.vw / cam.zoom + 40, 60);
  }
  const grad = g.createLinearGradient(0, seaY, 0, seaY + 60);
  grad.addColorStop(0, w.top);
  grad.addColorStop(1, w.deep);
  g.globalAlpha = w.lava ? 1 : 0.82;
  band(g, cam, seaY, t, 0, 3.5, grad);
  g.globalAlpha = 1;
  // écume / croûte claire sur la crête
  g.strokeStyle = w.foam;
  g.lineWidth = 1.5;
  g.globalAlpha = 0.6;
  g.beginPath();
  const left = cam.toWorld(0, 0).x - 20;
  const right = cam.toWorld(cam.vw, 0).x + 20;
  for (let x = left; x <= right; x += 5) {
    const y = seaY + Math.sin(x * 0.035 + t * 1.8) * 3.5 + Math.sin(x * 0.011 - t * 0.9) * 2.8;
    if (x === left) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.globalAlpha = 1;
  band(g, cam, seaY + 16, t, 2.4, 2.5, w.deep);
}
