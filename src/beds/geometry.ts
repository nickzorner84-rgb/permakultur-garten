/** Geometrie für Beete auf dem Plan (US-1.3). Alle Werte in Metern, Ursprung oben links (Nordwest). */

export const GRID = 0.5;
export const MIN_SIZE = 0.5;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export function snap(v: number, step = GRID): number {
  return Math.round(v / step) * step;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Hält ein Rechteck vollständig im Garten und auf Mindestgröße. */
export function clampRect(r: Rect, gw: number, gl: number): Rect {
  const w = clamp(r.w, MIN_SIZE, gw);
  const h = clamp(r.h, MIN_SIZE, gl);
  return { x: clamp(r.x, 0, gw - w), y: clamp(r.y, 0, gl - h), w, h };
}

/** Rechteck aus zwei Punkten (Ziehen), am Raster ausgerichtet. */
export function rectFromPoints(a: Point, b: Point, gw: number, gl: number): Rect {
  const x1 = snap(clamp(Math.min(a.x, b.x), 0, gw));
  const y1 = snap(clamp(Math.min(a.y, b.y), 0, gl));
  const x2 = snap(clamp(Math.max(a.x, b.x), 0, gw));
  const y2 = snap(clamp(Math.max(a.y, b.y), 0, gl));
  return clampRect({ x: x1, y: y1, w: Math.max(x2 - x1, MIN_SIZE), h: Math.max(y2 - y1, MIN_SIZE) }, gw, gl);
}

export function moveRect(r: Rect, dx: number, dy: number, gw: number, gl: number): Rect {
  return clampRect({ ...r, x: snap(r.x + dx), y: snap(r.y + dy) }, gw, gl);
}

/** Größe über die Ecke unten rechts ändern. */
export function resizeRect(r: Rect, dw: number, dh: number, gw: number, gl: number): Rect {
  const w = clamp(snap(r.w + dw), MIN_SIZE, gw - r.x);
  const h = clamp(snap(r.h + dh), MIN_SIZE, gl - r.y);
  return { ...r, w, h };
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Erste freie Stelle für ein neues Beet (zeilenweise am Raster gesucht); sonst oben links. */
export function findFreeSpot(size: { w: number; h: number }, taken: Rect[], gw: number, gl: number): Rect {
  const w = Math.min(size.w, gw);
  const h = Math.min(size.h, gl);
  for (let y = 0; y + h <= gl + 1e-9; y += GRID) {
    for (let x = 0; x + w <= gw + 1e-9; x += GRID) {
      const r = { x, y, w, h };
      if (!taken.some((t) => overlaps(r, t))) return r;
    }
  }
  return { x: 0, y: 0, w, h };
}

export function fmtM(n: number): string {
  return n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}
