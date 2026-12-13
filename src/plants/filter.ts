import type { Category, Light, Plant, SoilType } from './types';

export interface PlantFilter {
  query: string;
  categories: Category[];
  light: Light[];
  soil: SoilType[];
}

export const EMPTY_FILTER: PlantFilter = { query: '', categories: [], light: [], soil: [] };

/** Kleinbuchstaben, Umlaute als ae/oe/ue/ss, sonstige Akzente entfernt. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

/** Wie normalize, aber Umlaute ohne e (ä → a): für Tastaturen ohne Umlaute. */
function normalizePlain(s: string): string {
  return s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function matchesQuery(p: Plant, q: string): boolean {
  if (!q) return true;
  const names = [p.nameDe, p.nameBotanical, ...(p.synonyms ?? [])];
  const hay = [...names.map(normalize), ...names.map(normalizePlain)];
  return normalize(q)
    .split(/\s+/)
    .every((word) => hay.some((h) => h.includes(word)));
}

/**
 * Suche und Filter (US-2.3). Innerhalb einer Filtergruppe gilt „oder“
 * (Sonne oder Halbschatten), zwischen den Gruppen „und“.
 */
export function filterPlants(plants: Plant[], f: PlantFilter): Plant[] {
  return plants
    .filter((p) => matchesQuery(p, f.query))
    .filter((p) => f.categories.length === 0 || f.categories.includes(p.category))
    .filter((p) => f.light.length === 0 || p.light.some((l) => f.light.includes(l)))
    .filter((p) => f.soil.length === 0 || p.soil.types.some((s) => f.soil.includes(s)))
    .sort((a, b) => a.nameDe.localeCompare(b.nameDe, 'de'));
}

export function isFiltered(f: PlantFilter): boolean {
  return f.query.trim() !== '' || f.categories.length > 0 || f.light.length > 0 || f.soil.length > 0;
}
