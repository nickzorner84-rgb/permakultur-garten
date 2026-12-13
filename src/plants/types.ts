/**
 * Datenmodell Pflanzensteckbrief (US-2.1).
 * Ausführliche Beschreibung: docs/datenformat-pflanzen.md
 */

export const CATEGORIES = ['gemuese', 'kraeuter', 'beerenstrauch', 'obstbaum', 'nussbaum', 'gruenduengung', 'begleitpflanze'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  gemuese: 'Gemüse',
  kraeuter: 'Kräuter',
  beerenstrauch: 'Beerenstrauch',
  obstbaum: 'Obstbaum',
  nussbaum: 'Nussbaum',
  gruenduengung: 'Gründüngung',
  begleitpflanze: 'Begleitpflanze',
};

export const LIGHT = ['sonne', 'halbschatten', 'schatten'] as const;
export type Light = (typeof LIGHT)[number];

export const SOIL_TYPES = ['sandig', 'lehmig', 'tonig'] as const;
export type SoilType = (typeof SOIL_TYPES)[number];

export const LEVELS = ['gering', 'mittel', 'hoch'] as const;
export type Level = (typeof LEVELS)[number];

export const FEEDERS = ['starkzehrer', 'mittelzehrer', 'schwachzehrer'] as const;
export type Feeder = (typeof FEEDERS)[number];

export const LIFECYCLES = ['einjaehrig', 'zweijaehrig', 'mehrjaehrig'] as const;
export type Lifecycle = (typeof LIFECYCLES)[number];

/** Monat 1 (Januar) bis 12 (Dezember) */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface Range {
  min: number;
  max: number;
}

export interface Source {
  /** Titel der Quelle, z. B. Buch, Merkblatt oder Datenbank */
  title: string;
  url?: string;
  /** Herausgeber oder Autor */
  publisher?: string;
  /** Abrufdatum bei Webquellen, ISO-Format YYYY-MM-DD */
  accessed?: string;
  /** Felder, die diese Quelle belegt, z. B. ["spacingCm", "months"]. Felder ohne Beleg gelten als Erfahrungswert. */
  fields?: SourcedField[];
  /**
   * "beleg" (Standard): die Quelle belegt die Werte in `fields`.
   * "gegenpruefung": die Werte in `fields` wurden mit dieser Quelle verglichen; sie zählt nicht als Beleg.
   */
  role?: SourceRole;
  /** Nur bei Gegenprüfung: festgestellte Abweichungen, je ein Satz */
  deviations?: string[];
}

export const SOURCE_ROLES = ['beleg', 'gegenpruefung'] as const;
export type SourceRole = (typeof SOURCE_ROLES)[number];

/** Fachliche Felder, die eine Quelle belegen kann. */
export const SOURCED_FIELDS = [
  'family',
  'lifecycle',
  'light',
  'soil',
  'ph',
  'water',
  'feeder',
  'hardinessC',
  'heightCm',
  'widthCm',
  'spacingCm',
  'months',
] as const;
export type SourcedField = (typeof SOURCED_FIELDS)[number];

export interface Plant {
  /** eindeutige, stabile Kennung in Kleinbuchstaben, z. B. "tomate" */
  id: string;
  nameDe: string;
  /** weitere deutsche Namen, auch regionale (für die Suche) */
  synonyms?: string[];
  nameBotanical: string;
  /** Pflanzenfamilie, botanisch (für Fruchtfolge), z. B. "Solanaceae" */
  family: string;
  category: Category;
  lifecycle: Lifecycle;
  /** geeignete Lichtverhältnisse; mehrere möglich */
  light: Light[];
  soil: {
    /** geeignete Bodenarten */
    types: SoilType[];
    /** Anspruch an den Humusgehalt */
    humus: Level;
  };
  /** geeigneter pH-Bereich, z. B. { min: 6, max: 7.5 } */
  ph: Range;
  water: Level;
  feeder: Feeder;
  /** tiefste Temperatur in °C, die die Pflanze (Gehölz/Staude) übersteht; bei Einjährigen die Frostgrenze der Jungpflanze */
  hardinessC: number;
  /** Wuchshöhe in cm */
  heightCm: Range;
  /** Wuchsbreite in cm */
  widthCm: Range;
  /** Pflanzabstand in cm */
  spacingCm: {
    inRow: number;
    betweenRows?: number;
  };
  months: {
    /** Vorkultur im Haus */
    sowIndoor?: Month[];
    /** Direktsaat ins Freiland */
    sowOutdoor?: Month[];
    /** Auspflanzen / Pflanzzeit */
    plant?: Month[];
    harvest: Month[];
  };
  /** mindestens eine Quelle */
  sources: Source[];
  /** Freitext-Notiz, optional */
  note?: string;
}
