import { describe, expect, it } from 'vitest';
import { PLANTS } from './data';
import { EMPTY_FILTER, filterPlants, isFiltered, normalize } from './filter';

const ids = (f: Partial<typeof EMPTY_FILTER>) => filterPlants(PLANTS, { ...EMPTY_FILTER, ...f }).map((p) => p.id);

describe('Suche (US-2.3)', () => {
  it('findet deutsche und botanische Namen, auch Teilwörter', () => {
    expect(ids({ query: 'möhre' })).toEqual(['moehre']);
    expect(ids({ query: 'Daucus' })).toEqual(['moehre']);
    expect(ids({ query: 'kohl' })).toEqual(expect.arrayContaining(['kohlrabi', 'weisskohl']));
    expect(ids({ query: 'solanum' })).toEqual(expect.arrayContaining(['tomate', 'kartoffel']));
  });
  it('findet Synonyme und Schreibweisen ohne Umlaut', () => {
    expect(ids({ query: 'Karotte' })).toEqual(['moehre']);
    expect(ids({ query: 'moehre' })).toEqual(['moehre']);
    expect(ids({ query: 'Mohre' })).toEqual(['moehre']);
    expect(ids({ query: 'kurbis' })).toEqual(['kuerbis']);
    expect(ids({ query: 'Lauch' })).toEqual(['porree', 'schnittlauch']);
    expect(normalize('Weißkohl')).toBe('weisskohl');
  });
});

describe('Filter (US-2.3)', () => {
  it('lassen sich kombinieren: Kräuter UND Halbschatten', () => {
    const r = filterPlants(PLANTS, { ...EMPTY_FILTER, categories: ['kraeuter'], light: ['halbschatten'] });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.category === 'kraeuter' && p.light.includes('halbschatten'))).toBe(true);
  });
  it('kombinieren Suche, Licht und Boden', () => {
    const r = filterPlants(PLANTS, { query: 'bohne', categories: [], light: ['sonne'], soil: ['sandig'] });
    expect(r.map((p) => p.id).sort()).toEqual(['buschbohne', 'stangenbohne']);
  });
  it('innerhalb einer Gruppe gilt „oder“', () => {
    expect(ids({ soil: ['sandig', 'tonig'] }).length).toBeGreaterThan(ids({ soil: ['tonig'] }).length);
  });
  it('erkennt, ob gefiltert ist', () => {
    expect(isFiltered(EMPTY_FILTER)).toBe(false);
    expect(isFiltered({ ...EMPTY_FILTER, light: ['sonne'] })).toBe(true);
  });
});
