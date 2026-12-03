/* Les gestes sur le terrain : glisser pour déplacer la vue, pincer (ou molette) pour zoomer,
   toucher pour choisir une cible, double toucher pour revenir sur le pote qui joue. */
import type { Camera } from '../render/camera';

export interface GestureActions {
  tap: (x: number, y: number) => void;
  recenter: () => void;
}

interface Pt {
  x: number;
  y: number;
  sx: number;
  sy: number;
}

export class Gestures {
  private pts = new Map<number, Pt>();
  private moved = false;
  private pinch = 0;
  private lastTap = 0;
  private readonly handlers: [string, (e: Event) => void][];

  constructor(
    private readonly el: HTMLElement,
    private readonly cam: () => Camera,
    private readonly actions: GestureActions,
  ) {
    this.handlers = [
      ['pointerdown', (e) => this.downEv(e as PointerEvent)],
      ['pointermove', (e) => this.moveEv(e as PointerEvent)],
      ['pointerup', (e) => this.upEv(e as PointerEvent)],
      ['pointercancel', (e) => this.pts.delete((e as PointerEvent).pointerId)],
      ['wheel', (e) => this.wheel(e as WheelEvent)],
      ['contextmenu', (e) => e.preventDefault()],
    ];
    for (const [n, h] of this.handlers) el.addEventListener(n, h, { passive: false });
  }

  private downEv(e: PointerEvent): void {
    this.el.setPointerCapture?.(e.pointerId);
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (this.pts.size === 1) this.moved = false;
    if (this.pts.size === 2) this.pinch = this.spread();
  }

  private spread(): number {
    const [a, b] = [...this.pts.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private center(): { x: number; y: number } {
    const all = [...this.pts.values()];
    return {
      x: all.reduce((s, p) => s + p.x, 0) / all.length,
      y: all.reduce((s, p) => s + p.y, 0) / all.length,
    };
  }

  private moveEv(e: PointerEvent): void {
    const p = this.pts.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    const before = this.center();
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) this.moved = true;
    const cam = this.cam();
    if (this.pts.size >= 2) {
      const d = this.spread();
      const c = this.center();
      if (this.pinch > 0 && d > 0) cam.zoomAt(c.x, c.y, d / this.pinch);
      this.pinch = d;
      cam.pan(c.x - before.x, c.y - before.y);
      this.moved = true;
    } else if (this.moved) cam.pan(dx, dy);
  }

  private upEv(e: PointerEvent): void {
    const p = this.pts.get(e.pointerId);
    this.pts.delete(e.pointerId);
    if (!p || this.moved || this.pts.size > 0) return;
    const now = performance.now();
    if (now - this.lastTap < 300) {
      this.lastTap = 0;
      this.actions.recenter();
      return;
    }
    this.lastTap = now;
    const r = this.el.getBoundingClientRect();
    const w = this.cam().toWorld(e.clientX - r.left, e.clientY - r.top);
    this.actions.tap(w.x, w.y);
  }

  private wheel(e: WheelEvent): void {
    e.preventDefault();
    const r = this.el.getBoundingClientRect();
    this.cam().zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
  }

  dispose(): void {
    for (const [n, h] of this.handlers) this.el.removeEventListener(n, h);
  }
}
