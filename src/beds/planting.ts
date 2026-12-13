import type { Plant } from '../plants/types';
import type { Bed } from './model';

export interface PlantingLayout {
  plant: Plant;
  /** Fläche für diese Pflanze in m (Streifen quer über das Beet) */
  areaW: number;
  areaH: number;
  /** Reihenabstand × Abstand in der Reihe in cm */
  rowCm: number;
  inRowCm: number;
  rows: number;
  perRow: number;
  count: number;
}

/**
 * Wie viele Pflanzen passen auf eine Fläche? Jede Pflanze braucht ein Rechteck aus
 * Reihenabstand × Abstand in der Reihe; am Rand bleibt je ein halber Abstand frei.
 * Die Reihen laufen in die Richtung, in der mehr Pflanzen Platz finden.
 */
export function fitCount(wM: number, hM: number, rowCm: number, inRowCm: number) {
  const fit = (lenM: number, cm: number) => Math.floor((lenM * 100 + 1e-6) / cm);
  const a = { rows: fit(wM, rowCm), perRow: fit(hM, inRowCm) };
  const b = { rows: fit(hM, rowCm), perRow: fit(wM, inRowCm) };
  const best = a.rows * a.perRow >= b.rows * b.perRow ? a : b;
  return { ...best, count: best.rows * best.perRow };
}

/**
 * Verteilt die Pflanzen eines Beets auf gleich breite Streifen quer zur langen Seite
 * und rechnet je Streifen die Anzahl aus. Ohne eingezeichnetes Beet (kein rect) gibt es keine Anzahl.
 */
export function layoutPlantings(bed: Bed, plants: Plant[]): PlantingLayout[] | null {
  const list = (bed.plantings ?? []).map((pl) => plants.find((p) => p.id === pl.plantId)).filter((p): p is Plant => !!p);
  if (!bed.rect) return null;
  const { w, h } = bed.rect;
  const n = list.length || 1;
  const longIsW = w >= h;
  const areaW = longIsW ? w / n : w;
  const areaH = longIsW ? h : h / n;
  return list.map((plant) => {
    const inRowCm = plant.spacingCm.inRow;
    const rowCm = plant.spacingCm.betweenRows ?? inRowCm;
    return { plant, areaW, areaH, rowCm, inRowCm, ...fitCount(areaW, areaH, rowCm, inRowCm) };
  });
}

export function addPlanting(bed: Bed, plantId: string): Bed {
  if (bed.plantings?.some((p) => p.plantId === plantId)) return bed;
  return { ...bed, plantings: [...(bed.plantings ?? []), { plantId }] };
}

export function removePlanting(bed: Bed, plantId: string): Bed {
  const rest = (bed.plantings ?? []).filter((p) => p.plantId !== plantId);
  const { plantings: _drop, ...plain } = bed;
  return rest.length ? { ...plain, plantings: rest } : plain;
}
