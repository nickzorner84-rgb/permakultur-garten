import { describe, expect, it } from 'vitest';
import { clampRect, findFreeSpot, moveRect, rectFromPoints, resizeRect, snap } from './geometry';

describe('Raster 0,5 m (US-1.3)', () => {
  it('rastet auf 0,5 m ein', () => {
    expect(snap(1.2)).toBe(1);
    expect(snap(1.3)).toBe(1.5);
    expect(snap(2.74)).toBe(2.5);
  });
  it('baut ein Rechteck aus zwei Punkten in beliebiger Ziehrichtung', () => {
    expect(rectFromPoints({ x: 3.2, y: 2.1 }, { x: 1.1, y: 0.4 }, 10, 10)).toEqual({ x: 1, y: 0.5, w: 2, h: 1.5 });
  });
  it('hält Beete im Garten', () => {
    expect(clampRect({ x: 9, y: -1, w: 3, h: 1 }, 10, 8)).toEqual({ x: 7, y: 0, w: 3, h: 1 });
    expect(moveRect({ x: 1, y: 1, w: 2, h: 1 }, 20, 20, 10, 8)).toEqual({ x: 8, y: 7, w: 2, h: 1 });
  });
  it('ändert die Größe mit Mindestgröße 0,5 m und Gartenrand', () => {
    expect(resizeRect({ x: 1, y: 1, w: 2, h: 1 }, 1.3, -5, 10, 8)).toEqual({ x: 1, y: 1, w: 3.5, h: 0.5 });
    expect(resizeRect({ x: 8, y: 1, w: 1, h: 1 }, 5, 0, 10, 8)).toEqual({ x: 8, y: 1, w: 2, h: 1 });
  });
  it('findet eine freie Stelle neben vorhandenen Beeten', () => {
    expect(findFreeSpot({ w: 2, h: 1 }, [{ x: 0, y: 0, w: 2, h: 1 }], 10, 8)).toEqual({ x: 2, y: 0, w: 2, h: 1 });
  });
});
