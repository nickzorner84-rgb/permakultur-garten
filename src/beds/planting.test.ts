import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants/data';
import { addPlanting, fitCount, layoutPlantings, removePlanting } from './planting';
import type { Bed } from './model';

const bed = (w: number, h: number): Bed => ({ id: 'b', name: 'Beet', rect: { x: 0, y: 0, w, h } });

describe('Pflanzen ins Beet setzen (US-6.2)', () => {
  it('rechnet Anzahl aus Fläche und Pflanzabstand', () => {
    // Kopfsalat 30 × 25 cm auf 1,2 × 2 m: 4 Reihen à 8
    expect(fitCount(1.2, 2, 30, 25)).toEqual({ rows: 4, perRow: 8, count: 32 });
    // Ausrichtung wird gewählt: 1 × 0,5 m, 50 × 25 cm → 2 Reihen à 2 = 4 statt 1 × 2 = 2
    expect(fitCount(1, 0.5, 50, 25).count).toBe(4);
    // zu klein
    expect(fitCount(1, 1, 140, 140).count).toBe(0);
  });

  it('teilt das Beet in Streifen, eine Pflanzenart je Streifen', () => {
    let b = bed(1.2, 2);
    b = addPlanting(b, 'kopfsalat');
    b = addPlanting(b, 'radieschen');
    b = addPlanting(b, 'kopfsalat'); // doppelt wird ignoriert
    const l = layoutPlantings(b, PLANTS)!;
    expect(l.map((x) => x.plant.id)).toEqual(['kopfsalat', 'radieschen']);
    expect(l[0]).toMatchObject({ areaW: 1.2, areaH: 1, rowCm: 30, inRowCm: 25, count: 16 });
    // Radieschen 10 × 5 cm auf 1,2 × 1 m
    expect(l[1].count).toBe(12 * 20);
  });

  it('ohne eingezeichnetes Beet keine Anzahl; Entfernen räumt auf', () => {
    const b = addPlanting({ id: 'b', name: 'B' }, 'tomate');
    expect(layoutPlantings(b, PLANTS)).toBeNull();
    expect(removePlanting(b, 'tomate')).toEqual({ id: 'b', name: 'B' });
  });
});
