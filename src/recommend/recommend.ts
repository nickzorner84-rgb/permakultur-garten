import type { LightValue } from '../beds/model';
import { phLabel, type SoilInfo } from '../beds/soil';
import type { Plant } from '../plants/types';
import { LIGHT_LABEL, deNum } from '../plants/labels';

/**
 * Wintertief, mit dem die Empfehlung rechnet: −15 °C, Winterhärtezone 7a,
 * in den meisten Lagen Süddeutschlands. Hochlagen sind kälter (siehe Glossar „Winterhärte“).
 */
export const WINTER_MIN_C = -15;

export type Fit = 'gut' | 'bedingt' | 'nicht';

export interface Site {
  light?: LightValue;
  soil: SoilInfo;
}

interface Finding {
  /** 0 = passt, 1 = kleiner Abzug, 3 = passt nicht */
  penalty: 0 | 1 | 3;
  text: string;
}

export interface Recommendation {
  plant: Plant;
  fit: Fit;
  /** kleiner ist besser */
  penalty: number;
  /** Ein Satz: warum die Pflanze passt oder was nicht passt */
  reason: string;
  /** Kriterien, die mangels Angabe nicht geprüft wurden */
  unknown: string[];
}

const FIT_RANK: Record<Fit, number> = { gut: 0, bedingt: 1, nicht: 2 };

const LIGHT_RANK: Record<LightValue, number> = { sonne: 0, halbschatten: 1, schatten: 2 };

function checkLight(p: Plant, light?: LightValue): Finding | null {
  if (!light) return null;
  if (p.light.includes(light)) return { penalty: 0, text: light === 'sonne' ? 'mag die Sonne' : `verträgt ${LIGHT_LABEL[light]}` };
  const darkest = Math.max(...p.light.map((l) => LIGHT_RANK[l]));
  if (LIGHT_RANK[light] > darkest) {
    const need = p.light.includes('halbschatten') ? 'mindestens Halbschatten' : 'volle Sonne';
    return { penalty: 3, text: `braucht ${need}, das Beet hat ${LIGHT_LABEL[light]}` };
  }
  // heller als nötig, z. B. Schattenpflanze in der Sonne
  return { penalty: 1, text: `mag es schattiger, das Beet hat ${LIGHT_LABEL[light]}` };
}

function checkSoil(p: Plant, soil: SoilInfo): Finding[] {
  const out: Finding[] = [];
  if (soil.type) {
    out.push(
      p.soil.types.includes(soil.type)
        ? { penalty: 0, text: `wächst gut auf ${soil.type}em Boden` }
        : { penalty: 1, text: `mag lieber ${p.soil.types.map((t) => `${t}en`).join(' oder ')} Boden als ${soil.type}en` },
    );
  }
  if (soil.moisture) {
    if (p.water === 'gering' && soil.moisture === 'feucht') out.push({ penalty: 3, text: 'verträgt keinen nassen Boden' });
    else if (p.water === 'hoch' && soil.moisture === 'trocken') out.push({ penalty: 1, text: 'braucht viel Wasser, der Boden ist trocken' });
    else if (p.water === 'gering' && soil.moisture === 'trocken') out.push({ penalty: 0, text: 'kommt mit trockenem Boden zurecht' });
  }
  if (soil.humus) {
    if (p.soil.humus === 'hoch' && soil.humus === 'gering') out.push({ penalty: 1, text: 'braucht humusreichen Boden, also Kompost' });
    else if (p.soil.humus === 'gering' && soil.humus === 'hoch') out.push({ penalty: 1, text: 'mag mageren Boden, dieser ist sehr humusreich' });
  }
  if (soil.ph !== undefined) {
    const { min, max } = p.ph;
    const off = soil.ph < min ? min - soil.ph : soil.ph > max ? soil.ph - max : 0;
    const range = `${deNum(min)}–${deNum(max)}`;
    if (off === 0) out.push({ penalty: 0, text: `passt zum pH ${phLabel(soil.ph)}` });
    else if (off <= 0.5) out.push({ penalty: 1, text: `mag pH ${range}, der Boden hat ${phLabel(soil.ph)}` });
    else out.push({ penalty: 3, text: `braucht pH ${range}, der Boden hat ${phLabel(soil.ph)}` });
  }
  return out;
}

function checkWinter(p: Plant): Finding | null {
  // Nur Mehrjährige müssen im Beet überwintern.
  if (p.lifecycle !== 'mehrjaehrig') return null;
  if (p.hardinessC <= WINTER_MIN_C) return { penalty: 0, text: 'ist winterhart' };
  return { penalty: 1, text: `ist nur bis ${deNum(p.hardinessC)} °C winterhart und braucht Winterschutz` };
}

const joinDe = (parts: string[]) =>
  parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}`;

export function recommendOne(p: Plant, site: Site): Recommendation {
  const findings = [checkLight(p, site.light), ...checkSoil(p, site.soil), checkWinter(p)].filter((f): f is Finding => f !== null);
  const penalty = findings.reduce((s, f) => s + f.penalty, 0);
  const bad = findings.filter((f) => f.penalty > 0).sort((a, b) => b.penalty - a.penalty);
  const good = findings.filter((f) => f.penalty === 0);
  const fit: Fit = bad.some((f) => f.penalty === 3) ? 'nicht' : bad.length ? 'bedingt' : 'gut';
  const unknown = [!site.light && 'Licht', !site.soil.type && 'Bodenart', site.soil.ph === undefined && 'pH-Wert'].filter(Boolean) as string[];

  let reason: string;
  if (fit === 'gut') {
    reason = good.length ? `Passt: ${p.nameDe} ${joinDe(good.slice(0, 3).map((f) => f.text))}.` : `Keine Einwände, aber Licht und Boden sind noch nicht erfasst.`;
  } else {
    const lead = fit === 'nicht' ? 'Passt nicht' : 'Passt bedingt';
    reason = `${lead}: ${p.nameDe} ${joinDe(bad.slice(0, 2).map((f) => f.text))}.`;
  }
  return { plant: p, fit, penalty, reason, unknown };
}

/** Pflanzen für ein Beet, sortiert nach Eignung (beste zuerst, dann alphabetisch). */
export function recommend(plants: Plant[], site: Site): Recommendation[] {
  return plants
    .map((p) => recommendOne(p, site))
    .sort((a, b) => FIT_RANK[a.fit] - FIT_RANK[b.fit] || a.penalty - b.penalty || a.plant.nameDe.localeCompare(b.plant.nameDe, 'de'));
}
