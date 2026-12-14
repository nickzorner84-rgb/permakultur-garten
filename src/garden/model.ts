import type { Bed } from '../beds/model';
import type { SoilInfo } from '../beds/soil';
import type { Feature } from '../plan/features';

export interface Garden {
  id: string;
  name: string;
  /** Breite (Ost-West) in Metern */
  widthM: number;
  /** Länge (Nord-Süd) in Metern */
  lengthM: number;
  /** Postleitzahl, optional */
  plz?: string;
  createdAt: string;
  /** Beete des Gartens; Lage und Größe folgen mit US-1.3 */
  beds?: Bed[];
  /** Bodenwerte als Vorgabe für alle Beete (US-5.1) */
  soil?: SoilInfo;
  /** Gebäude, Mauern, Hecken, Bäume (US-1.4) */
  features?: Feature[];
  /** Nordrichtung in Grad im Uhrzeigersinn ab „oben“ im Plan; fehlt = Norden oben (US-1.4) */
  northDeg?: number;
}

export interface GardenInput {
  name: string;
  widthM: string;
  lengthM: string;
  plz: string;
}

export const SIZE_MIN = 1;
export const SIZE_MAX = 200;

export type GardenErrors = Partial<Record<keyof GardenInput, string>>;

function parseMeters(raw: string): number {
  const n = Number(raw.trim().replace(',', '.'));
  return raw.trim() === '' ? NaN : n;
}

export type PlzRegion = 'BY' | 'BW' | 'BY/BW' | 'other';

/**
 * Grobe Zuordnung deutscher Postleitzahlen zu Bayern und Baden-Württemberg.
 * Die PLZ-Gebiete folgen nicht exakt den Landesgrenzen; an den Rändern
 * (z. B. 63…, 68…, 89…, 97…) ist die Zuordnung eine Näherung. Da eine
 * andere PLZ nur einen Hinweis auslöst, genügt das.
 */
export function plzRegion(plz: string): PlzRegion {
  if (!/^\d{5}$/.test(plz)) return 'other';
  const p2 = Number(plz.slice(0, 2));
  const p3 = Number(plz.slice(0, 3));
  if (p2 >= 70 && p2 <= 79) return 'BW';
  if (p2 === 68 || p2 === 69) return 'BW';
  if (p2 >= 80 && p2 <= 87) return 'BY';
  if (p2 >= 90 && p2 <= 96) return 'BY';
  if (p2 === 88) return 'BW';
  if (p2 === 89 || p2 === 97) return 'BY/BW';
  if (p3 >= 637 && p3 <= 639) return 'BY';
  return 'other';
}

export function isSouthGermanPlz(plz: string): boolean {
  return plzRegion(plz) !== 'other';
}

export function validateGarden(input: GardenInput): GardenErrors {
  const errors: GardenErrors = {};
  if (input.name.trim() === '') errors.name = 'Bitte gib deinem Garten einen Namen.';
  for (const key of ['widthM', 'lengthM'] as const) {
    const n = parseMeters(input[key]);
    if (Number.isNaN(n)) errors[key] = 'Bitte eine Zahl in Metern eingeben.';
    else if (n < SIZE_MIN || n > SIZE_MAX) errors[key] = `Erlaubt sind ${SIZE_MIN} bis ${SIZE_MAX} m.`;
  }
  const plz = input.plz.trim();
  if (plz !== '' && !/^\d{5}$/.test(plz)) errors.plz = 'Eine Postleitzahl hat 5 Ziffern.';
  return errors;
}

/** Hinweis (kein Fehler) für PLZ außerhalb Bayerns und Baden-Württembergs. */
export function plzHint(plz: string): string | null {
  const p = plz.trim();
  if (!/^\d{5}$/.test(p) || isSouthGermanPlz(p)) return null;
  return 'Diese PLZ liegt vermutlich nicht in Bayern oder Baden-Württemberg. Die Pflanzendaten sind für Süddeutschland ausgelegt; du kannst den Garten trotzdem anlegen.';
}

export function toGarden(input: GardenInput, existing?: Garden): Garden {
  const plz = input.plz.trim();
  return {
    id: existing?.id ?? newId(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    name: input.name.trim(),
    widthM: parseMeters(input.widthM),
    lengthM: parseMeters(input.lengthM),
    ...(plz ? { plz } : {}),
    ...(existing?.beds ? { beds: existing.beds } : {}),
    ...(existing?.soil ? { soil: existing.soil } : {}),
    ...(existing?.features ? { features: existing.features } : {}),
    ...(existing?.northDeg ? { northDeg: existing.northDeg } : {}),
  };
}

export function toInput(g?: Garden): GardenInput {
  return g
    ? { name: g.name, widthM: String(g.widthM), lengthM: String(g.lengthM), plz: g.plz ?? '' }
    : { name: '', widthM: '', lengthM: '', plz: '' };
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
