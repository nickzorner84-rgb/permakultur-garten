import type { Level, SoilType } from '../plants/types';

/** Bodenfeuchte im Jahresmittel */
export type Moisture = 'trocken' | 'frisch' | 'feucht';

/** Bodenangaben (US-5.1). Jedes Feld ist optional: unbekannt = nicht angegeben. */
export interface SoilInfo {
  type?: SoilType;
  moisture?: Moisture;
  humus?: Level;
  /** pH-Wert aus einem Bodentest (US-6.1), z. B. 6.5 */
  ph?: number;
}

export type SoilField = Exclude<keyof SoilInfo, 'ph'>;

/** Auswahl für den pH-Wert in halben Schritten */
export const PH_OPTIONS = [4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8];
export const phLabel = (ph: number) => String(ph).replace('.', ',');

interface Option<T extends string> {
  value: T;
  label: string;
  hint: string;
}

export const SOIL_FIELDS: { field: SoilField; label: string; glossary: string; options: Option<string>[] }[] = [
  {
    field: 'type',
    label: 'Bodenart',
    glossary: 'bodenart',
    options: [
      { value: 'sandig', label: 'sandig', hint: 'körnig, rieselt, trocknet schnell ab' },
      { value: 'lehmig', label: 'lehmig', hint: 'formbar, bricht beim dünnen Ausrollen' },
      { value: 'tonig', label: 'tonig', hint: 'klebrig, glänzt, wird bei Trockenheit hart' },
    ],
  },
  {
    field: 'moisture',
    label: 'Feuchte',
    glossary: 'bodenfeuchte',
    options: [
      { value: 'trocken', label: 'trocken', hint: 'trocknet nach Regen schnell aus' },
      { value: 'frisch', label: 'frisch', hint: 'meist leicht feucht, keine Staunässe' },
      { value: 'feucht', label: 'feucht', hint: 'lange nass, Pfützen bleiben stehen' },
    ],
  },
  {
    field: 'humus',
    label: 'Humusgehalt',
    glossary: 'humus',
    options: [
      { value: 'gering', label: 'gering', hint: 'hell, kaum Bodenleben' },
      { value: 'mittel', label: 'mittel', hint: 'mittelbraun, krümelig' },
      { value: 'hoch', label: 'hoch', hint: 'dunkel, locker, viele Regenwürmer' },
    ],
  },
];

/** Beetwerte überschreiben den Gartenwert; was das Beet nicht angibt, kommt vom Garten. */
export function effectiveSoil(gardenSoil: SoilInfo | undefined, bedSoil: SoilInfo | undefined): SoilInfo {
  return { ...(gardenSoil ?? {}), ...stripEmpty(bedSoil) };
}

export function stripEmpty(s: SoilInfo | undefined): SoilInfo {
  const out: SoilInfo = {};
  if (s?.type) out.type = s.type;
  if (s?.moisture) out.moisture = s.moisture;
  if (s?.humus) out.humus = s.humus;
  if (typeof s?.ph === 'number' && Number.isFinite(s.ph)) out.ph = s.ph;
  return out;
}

export function soilSummary(s: SoilInfo): string {
  const parts = [s.type, s.moisture && `${s.moisture}`, s.humus && `Humus ${s.humus}`, s.ph !== undefined && `pH ${phLabel(s.ph)}`].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Boden noch nicht erfasst';
}
