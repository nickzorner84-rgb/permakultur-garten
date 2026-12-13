import type { Rect } from '../beds/geometry';

/** Feste Elemente im Garten (US-1.4). Ihre Höhe braucht später die Schattenberechnung. */
export type FeatureType = 'gebaeude' | 'mauer' | 'hecke' | 'baum';

export interface Feature {
  id: string;
  type: FeatureType;
  /** frei wählbar, sonst der Typname */
  name?: string;
  /** Höhe in m, Pflicht */
  heightM: number;
  /** Lage und Größe in m; beim Baum die Krone */
  rect: Rect;
}

export const FEATURE_TYPES: { value: FeatureType; label: string; size: { w: number; h: number }; hint: string }[] = [
  { value: 'gebaeude', label: 'Gebäude', size: { w: 4, h: 3 }, hint: 'Haus, Garage, Gartenhaus' },
  { value: 'mauer', label: 'Mauer/Zaun', size: { w: 4, h: 0.5 }, hint: 'Mauer, blickdichter Zaun' },
  { value: 'hecke', label: 'Hecke', size: { w: 4, h: 1 }, hint: 'geschnittene oder frei wachsende Hecke' },
  { value: 'baum', label: 'Baum', size: { w: 3, h: 3 }, hint: 'Fläche = Kronendurchmesser' },
];

export const HEIGHT_MAX = 60;

export const featureLabel = (t: FeatureType) => FEATURE_TYPES.find((f) => f.value === t)!.label;
export const featureName = (f: Feature) => f.name?.trim() || featureLabel(f.type);

/** Prüft die Höhe; gibt eine Fehlermeldung oder null zurück. */
export function heightError(text: string): string | null {
  if (text.trim() === '') return 'Bitte gib die Höhe in m an.';
  const v = Number(text.trim().replace(',', '.'));
  if (!Number.isFinite(v)) return 'Bitte eine Zahl eingeben, z. B. 2,5.';
  if (v <= 0) return 'Die Höhe muss größer als 0 sein.';
  if (v > HEIGHT_MAX) return `Höchstens ${HEIGHT_MAX} m.`;
  return null;
}

export function newFeature(type: FeatureType, heightM: number, rect: Rect, name?: string): Feature {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, type, heightM, rect, ...(name?.trim() ? { name: name.trim() } : {}) };
}

/** Nordrichtung in Grad im Uhrzeigersinn ab „oben“, normiert auf 0–359. */
export const normDeg = (d: number) => ((Math.round(d) % 360) + 360) % 360;

export function northText(deg: number): string {
  const d = normDeg(deg);
  if (d === 0) return 'Norden oben';
  return d <= 180 ? `Norden ${d}° rechts von oben` : `Norden ${360 - d}° links von oben`;
}
