/* Le terrain : un masque d'un octet par pixel (0 = vide, 1 = sol). Tout y est destructible ; les
   explosions y creusent des cercles et la planche y ajoute une poutre. */

export class Terrain {
  readonly data: Uint8Array;

  constructor(
    readonly w: number,
    readonly h: number,
    data?: Uint8Array,
  ) {
    this.data = data ?? new Uint8Array(w * h);
  }

  /** Hors de la carte : vide (on peut tomber par les côtés et voler au-dessus). */
  solid(x: number, y: number): boolean {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return false;
    return this.data[yi * this.w + xi] === 1;
  }

  set(x: number, y: number, v: 0 | 1): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = v;
  }

  /** Un disque entièrement vide ? (test sur le pourtour et le centre) */
  circleFree(cx: number, cy: number, r: number): boolean {
    if (this.solid(cx, cy)) return false;
    const n = r < 4 ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (this.solid(cx + Math.cos(a) * r, cy + Math.sin(a) * r)) return false;
    }
    if (r >= 5) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        if (this.solid(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5)) return false;
      }
    }
    return true;
  }

  /** Normale de la surface près d'un point (pointe vers le vide), ou null en plein vide. */
  normal(cx: number, cy: number, r: number): { x: number; y: number } | null {
    let sx = 0;
    let sy = 0;
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) {
      for (let dx = -ri; dx <= ri; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        if (this.solid(cx + dx, cy + dy)) {
          sx -= dx;
          sy -= dy;
        }
      }
    }
    const len = Math.hypot(sx, sy);
    if (len < 0.001) return null;
    return { x: sx / len, y: sy / len };
  }

  /** Creuse un disque ; renvoie le nombre de pixels retirés. */
  carve(cx: number, cy: number, r: number): number {
    let n = 0;
    const r2 = r * r;
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const half = Math.sqrt(Math.max(0, r2 - dy * dy));
      const x0 = Math.max(0, Math.floor(cx - half));
      const x1 = Math.min(this.w - 1, Math.ceil(cx + half));
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + dy * dy <= r2 && this.data[row + x]) {
          this.data[row + x] = 0;
          n++;
        }
      }
    }
    return n;
  }

  /** Remplit un rectangle tourné (la planche) : centre, demi-longueur, demi-épaisseur, angle. */
  fillBeam(cx: number, cy: number, hl: number, ht: number, angle: number): void {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const ext = Math.ceil(hl + ht);
    for (let y = Math.floor(cy - ext); y <= cy + ext; y++) {
      for (let x = Math.floor(cx - ext); x <= cx + ext; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const u = dx * c + dy * s;
        const v = -dx * s + dy * c;
        if (Math.abs(u) <= hl && Math.abs(v) <= ht) this.set(x, y, 1);
      }
    }
  }

  /** Ajoute au sol les pixels opaques d'une image (objet de décor incrusté). */
  stamp(left: number, top: number, w: number, h: number, alpha: Uint8Array): void {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) if (alpha[y * w + x]) this.set(left + x, top + y, 1);
    }
  }

  /** Premier pixel de sol en descendant depuis y (ou -1). */
  groundBelow(x: number, y: number, maxDepth = this.h): number {
    for (let yy = Math.max(0, Math.floor(y)); yy < Math.min(this.h, y + maxDepth); yy++)
      if (this.solid(x, yy)) return yy;
    return -1;
  }

  /** Premier point de sol sur un segment (lancer de rayon), ou null. */
  raycast(x0: number, y0: number, dx: number, dy: number, len: number): { x: number; y: number } | null {
    for (let t = 0; t <= len; t += 1) {
      const x = x0 + dx * t;
      const y = y0 + dy * t;
      if (this.solid(x, y)) return { x, y };
    }
    return null;
  }

  clone(): Terrain {
    return new Terrain(this.w, this.h, this.data.slice());
  }
}
