import { CATEGORIES, FEEDERS, LEVELS, LIFECYCLES, LIGHT, SOIL_TYPES, SOURCED_FIELDS, SOURCE_ROLES, type Plant, type Source, type SourcedField } from './types';

export interface ValidationIssue {
  id: string;
  path: string;
  message: string;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Prüft einen Datensatz gegen das Pflanzenformat; gibt alle gefundenen Probleme zurück. */
export function validatePlant(raw: unknown): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const id = isObj(raw) && isStr(raw.id) ? raw.id : '?';
  const fail = (path: string, message: string) => issues.push({ id, path, message });

  if (!isObj(raw)) {
    fail('', 'Eintrag ist kein Objekt');
    return issues;
  }
  const p = raw;

  if (!isStr(p.id) || !/^[a-z0-9-]+$/.test(p.id)) fail('id', 'nur Kleinbuchstaben, Ziffern und Bindestrich');
  for (const k of ['nameDe', 'nameBotanical', 'family'] as const) if (!isStr(p[k])) fail(k, 'Pflichtfeld (Text)');
  if (p.synonyms !== undefined && !(Array.isArray(p.synonyms) && p.synonyms.every(isStr))) fail('synonyms', 'Liste von Texten');

  const oneOf = (path: string, v: unknown, allowed: readonly string[]) => {
    if (typeof v !== 'string' || !allowed.includes(v)) fail(path, `einer von: ${allowed.join(', ')}`);
  };
  const listOf = (path: string, v: unknown, allowed: readonly string[]) => {
    if (!Array.isArray(v) || v.length === 0) return fail(path, 'mindestens ein Wert');
    v.forEach((x, i) => oneOf(`${path}[${i}]`, x, allowed));
    if (new Set(v).size !== v.length) fail(path, 'doppelte Werte');
  };
  const range = (path: string, v: unknown, lo: number, hi: number) => {
    if (!isObj(v) || !isNum(v.min) || !isNum(v.max)) return fail(path, 'Bereich { min, max } mit Zahlen');
    if (v.min > v.max) fail(path, 'min ist größer als max');
    if (v.min < lo || v.max > hi) fail(path, `Werte zwischen ${lo} und ${hi}`);
  };
  const months = (path: string, v: unknown, required: boolean) => {
    if (v === undefined) return required ? fail(path, 'Pflichtfeld (Monatsliste)') : undefined;
    if (!Array.isArray(v) || v.length === 0) return fail(path, 'Liste der Monate 1–12');
    if (!v.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) fail(path, 'Monate müssen 1 bis 12 sein');
  };

  oneOf('category', p.category, CATEGORIES);
  oneOf('lifecycle', p.lifecycle, LIFECYCLES);
  listOf('light', p.light, LIGHT);

  if (!isObj(p.soil)) fail('soil', 'Pflichtfeld { types, humus }');
  else {
    listOf('soil.types', p.soil.types, SOIL_TYPES);
    oneOf('soil.humus', p.soil.humus, LEVELS);
  }

  range('ph', p.ph, 3, 9);
  oneOf('water', p.water, LEVELS);
  oneOf('feeder', p.feeder, FEEDERS);
  if (!isNum(p.hardinessC) || p.hardinessC > 15 || p.hardinessC < -45) fail('hardinessC', 'Temperatur in °C zwischen -45 und 15');
  range('heightCm', p.heightCm, 1, 4000);
  range('widthCm', p.widthCm, 1, 3000);

  if (!isObj(p.spacingCm) || !isNum(p.spacingCm.inRow) || p.spacingCm.inRow <= 0) fail('spacingCm.inRow', 'Abstand in cm > 0');
  else if (p.spacingCm.betweenRows !== undefined && !(isNum(p.spacingCm.betweenRows) && p.spacingCm.betweenRows > 0))
    fail('spacingCm.betweenRows', 'Abstand in cm > 0');

  if (!isObj(p.months)) fail('months', 'Pflichtfeld');
  else {
    months('months.sowIndoor', p.months.sowIndoor, false);
    months('months.sowOutdoor', p.months.sowOutdoor, false);
    months('months.plant', p.months.plant, false);
    months('months.harvest', p.months.harvest, true);
    if (!p.months.sowIndoor && !p.months.sowOutdoor && !p.months.plant)
      fail('months', 'mindestens Aussaat (drinnen/draußen) oder Pflanzzeit angeben');
  }

  if (!Array.isArray(p.sources) || p.sources.length === 0) fail('sources', 'mindestens eine Quelle');
  else
    p.sources.forEach((s, i) => {
      if (!isObj(s) || !isStr(s.title)) return fail(`sources[${i}].title`, 'Titel der Quelle fehlt');
      if (s.url !== undefined && !(isStr(s.url) && /^https?:\/\//.test(s.url))) fail(`sources[${i}].url`, 'muss mit http(s):// beginnen');
      if (s.accessed !== undefined && !(isStr(s.accessed) && /^\d{4}-\d{2}-\d{2}$/.test(s.accessed)))
        fail(`sources[${i}].accessed`, 'Datum im Format YYYY-MM-DD');
      if (s.fields !== undefined && !(Array.isArray(s.fields) && s.fields.every((f) => (SOURCED_FIELDS as readonly string[]).includes(f as string))))
        fail(`sources[${i}].fields`, `Liste aus: ${SOURCED_FIELDS.join(', ')}`);
      if (s.role !== undefined && !(SOURCE_ROLES as readonly unknown[]).includes(s.role)) fail(`sources[${i}].role`, `eins von: ${SOURCE_ROLES.join(', ')}`);
      if (s.role === 'gegenpruefung' && !Array.isArray(s.fields)) fail(`sources[${i}].fields`, 'Gegenprüfung braucht die verglichenen Felder');
      if (s.deviations !== undefined && !(Array.isArray(s.deviations) && s.deviations.every(isStr)))
        fail(`sources[${i}].deviations`, 'Liste aus Texten');
    });

  return issues;
}

/** Prüft eine ganze Pflanzenliste inkl. eindeutiger IDs. */
export function validatePlants(list: unknown): ValidationIssue[] {
  if (!Array.isArray(list)) return [{ id: '?', path: '', message: 'Pflanzendaten müssen eine Liste sein' }];
  const issues = list.flatMap(validatePlant);
  const seen = new Set<string>();
  for (const p of list as Partial<Plant>[]) {
    if (p?.id && seen.has(p.id)) issues.push({ id: p.id, path: 'id', message: 'ID doppelt vergeben' });
    if (p?.id) seen.add(p.id);
  }
  return issues;
}

export function isPlant(raw: unknown): raw is Plant {
  return validatePlant(raw).length === 0;
}

/** Fachliche Felder, die keine Quelle belegt: in der App als „Erfahrungswert“ gekennzeichnet. */
export function unsourcedFields(p: Plant): SourcedField[] {
  // Eine Quelle ohne `fields` gilt als Beleg für alle Felder.
  // Gegenprüfungen zählen nicht als Beleg.
  const proofs = p.sources.filter(isProof);
  if (proofs.some((s) => !s.fields)) return [];
  const covered = new Set(proofs.flatMap((s) => s.fields ?? []));
  return SOURCED_FIELDS.filter((f) => !covered.has(f));
}

/** Quelle, die Werte belegt (keine Gegenprüfung). */
export function isProof(s: Source): boolean {
  return s.role !== 'gegenpruefung';
}

/** Belegende Quellen für ein Feld. */
export function proofsFor(p: Plant, field: SourcedField): Source[] {
  return p.sources.filter((s) => isProof(s) && (!s.fields || s.fields.includes(field)));
}
