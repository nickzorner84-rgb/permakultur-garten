import { describe, expect, it } from 'vitest';
import { PLANTS } from '../plants/data';
import { recommend, recommendOne } from './recommend';

const plant = (id: string) => PLANTS.find((p) => p.id === id)!;

describe('Pflanzen je Beet (US-6.1)', () => {
  it('Sonnenpflanze im Halbschatten passt nicht, mit Begründung in einem Satz', () => {
    const r = recommendOne(plant('tomate'), { light: 'halbschatten', soil: {} });
    expect(r.fit).toBe('nicht');
    expect(r.reason).toBe('Passt nicht: Tomate braucht volle Sonne, das Beet hat Halbschatten.');
  });

  it('erklärt, warum eine Pflanze passt', () => {
    const r = recommendOne(plant('kopfsalat'), { light: 'halbschatten', soil: { type: 'lehmig', ph: 6.5 } });
    expect(r.fit).toBe('gut');
    expect(r.reason).toBe('Passt: Kopfsalat verträgt Halbschatten, wächst gut auf lehmigem Boden und passt zum pH 6,5.');
    expect(r.reason.split('. ').length).toBe(1);
  });

  it('berücksichtigt Bodenart, Feuchte und pH', () => {
    expect(recommendOne(plant('thymian'), { light: 'sonne', soil: { type: 'tonig' } }).reason).toMatch(/mag lieber sandigen Boden als tonigen/);
    expect(recommendOne(plant('thymian'), { light: 'sonne', soil: { moisture: 'feucht' } }).fit).toBe('nicht');
    expect(recommendOne(plant('kartoffel'), { light: 'sonne', soil: { ph: 7 } }).fit).toBe('bedingt');
    expect(recommendOne(plant('kartoffel'), { light: 'sonne', soil: { ph: 8 } }).reason).toBe('Passt nicht: Kartoffel braucht pH 5–6,5, der Boden hat 8.');
  });

  it('berücksichtigt die Winterhärte bei Mehrjährigen', () => {
    const r = recommendOne(plant('rosmarin'), { light: 'sonne', soil: {} });
    expect(r.fit).toBe('bedingt');
    expect(r.reason).toMatch(/nur bis −10 °C winterhart/);
    expect(recommendOne(plant('schnittlauch'), { light: 'sonne', soil: {} }).reason).toMatch(/winterhart/);
    // Einjährige werden nicht nach Winterhärte bewertet
    expect(recommendOne(plant('basilikum'), { light: 'sonne', soil: {} }).fit).toBe('gut');
  });

  it('sortiert nach Eignung: gut vor bedingt vor nicht', () => {
    const list = recommend(PLANTS, { light: 'halbschatten', soil: { type: 'lehmig', moisture: 'frisch', ph: 6.5 } });
    expect(list).toHaveLength(PLANTS.length);
    const ranks = list.map((r) => ({ gut: 0, bedingt: 1, nicht: 2 })[r.fit]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    expect(list[0].fit).toBe('gut');
    expect(list.at(-1)!.fit).toBe('nicht');
  });

  it('meldet fehlende Angaben', () => {
    expect(recommendOne(plant('tomate'), { soil: {} }).unknown).toEqual(['Licht', 'Bodenart', 'pH-Wert']);
  });
});
