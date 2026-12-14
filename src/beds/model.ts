/** Lichtwert eines Beets (US-4.1). Gleiche Werte wie im Pflanzenformat. */
export type LightValue = 'sonne' | 'halbschatten' | 'schatten';

import type { SoilInfo } from './soil';
import type { Rect } from './geometry';

export interface Bed {
  id: string;
  name: string;
  /** von Hand gewählter Lichtwert; fehlt, solange noch nichts gewählt ist */
  light?: LightValue;
  /** Bodenangaben, die vom Gartenwert abweichen (US-5.1) */
  soil?: SoilInfo;
  /** Lage und Größe auf dem Plan in m (US-1.3); fehlt, solange das Beet nicht eingezeichnet ist */
  rect?: Rect;
  /** Pflanzen im Beet (US-6.2), in der Reihenfolge des Hinzufügens */
  plantings?: Planting[];
}

/** Eine Pflanzenart im Beet. Anzahl und Abstand rechnet die App aus Beetgröße und Pflanzabstand. */
export interface Planting {
  plantId: string;
}

export const LIGHT_OPTIONS: { value: LightValue; label: string; hours: string; hint: string }[] = [
  { value: 'sonne', label: 'Sonne', hours: 'mindestens 6 Stunden direkte Sonne', hint: 'z. B. Tomate, Kürbis, Paprika, Obstbäume' },
  { value: 'halbschatten', label: 'Halbschatten', hours: '3 bis 6 Stunden direkte Sonne', hint: 'z. B. Salat, Johannisbeere, viele Kräuter' },
  { value: 'schatten', label: 'Schatten', hours: 'weniger als 3 Stunden direkte Sonne', hint: 'z. B. Bärlauch, Waldmeister, manche Salate' },
];

export function lightLabel(v?: LightValue): string {
  return LIGHT_OPTIONS.find((o) => o.value === v)?.label ?? 'noch nicht festgelegt';
}

export function newBed(name: string, rect?: Rect): Bed {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, name: name.trim(), ...(rect ? { rect } : {}) };
}

/** Nächster freier Standardname „Beet N“. */
export function nextBedName(beds: Bed[]): string {
  const used = new Set(beds.map((b) => b.name.toLowerCase()));
  let n = beds.length + 1;
  while (used.has(`beet ${n}`)) n++;
  return `Beet ${n}`;
}
