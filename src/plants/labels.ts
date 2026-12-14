import type { Feeder, Level, Light, Plant, SoilType, SourcedField } from './types';

export const LIGHT_LABEL: Record<Light, string> = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' };
export const SOIL_LABEL: Record<SoilType, string> = { sandig: 'sandig', lehmig: 'lehmig', tonig: 'tonig' };
export const FEEDER_LABEL: Record<Feeder, string> = { starkzehrer: 'Starkzehrer', mittelzehrer: 'Mittelzehrer', schwachzehrer: 'Schwachzehrer' };
export const LEVEL_LABEL: Record<Level, string> = { gering: 'gering', mittel: 'mittel', hoch: 'hoch' };

export const FIELD_LABEL: Record<SourcedField, string> = {
  family: 'Familie',
  lifecycle: 'Lebensdauer',
  light: 'Licht',
  soil: 'Boden',
  ph: 'pH-Wert',
  water: 'Wasser',
  feeder: 'Nährstoffbedarf',
  hardinessC: 'Winterhärte',
  heightCm: 'Höhe',
  widthCm: 'Breite',
  spacingCm: 'Pflanzabstand',
  months: 'Monate',
};

/** Zahl deutsch formatiert, z. B. 6,5 und −15 */
export const deNum = (n: number) => String(n).replace('.', ',').replace('-', '−');

export const phText = (p: Plant) => `${deNum(p.ph.min)}–${deNum(p.ph.max)}`;

export const hardinessText = (c: number) => (c > 0 ? `kein Frost (unter ${deNum(c)} °C schützen)` : `bis ${deNum(c)} °C`);
