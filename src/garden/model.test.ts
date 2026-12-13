import { describe, expect, it } from 'vitest';
import { plzHint, plzRegion, toGarden, validateGarden } from './model';

const ok = { name: 'Hausgarten', widthM: '12', lengthM: '8', plz: '' };

describe('validateGarden', () => {
  it('akzeptiert gültige Eingaben', () => {
    expect(validateGarden(ok)).toEqual({});
    expect(validateGarden({ ...ok, widthM: '1', lengthM: '200' })).toEqual({});
    expect(validateGarden({ ...ok, widthM: '12,5' })).toEqual({});
  });
  it('verlangt einen Namen', () => {
    expect(validateGarden({ ...ok, name: '  ' }).name).toBeDefined();
  });
  it('prüft die Maße auf 1 bis 200 m', () => {
    expect(validateGarden({ ...ok, widthM: '' }).widthM).toBeDefined();
    expect(validateGarden({ ...ok, widthM: '0.5' }).widthM).toBeDefined();
    expect(validateGarden({ ...ok, lengthM: '201' }).lengthM).toBeDefined();
    expect(validateGarden({ ...ok, lengthM: 'abc' }).lengthM).toBeDefined();
  });
  it('prüft das PLZ-Format nur, wenn eine PLZ angegeben ist', () => {
    expect(validateGarden({ ...ok, plz: '1234' }).plz).toBeDefined();
    expect(validateGarden({ ...ok, plz: '10115' }).plz).toBeUndefined();
  });
});

describe('PLZ Süddeutschland', () => {
  it.each([
    ['80331', 'BY'], // München
    ['90402', 'BY'], // Nürnberg
    ['93047', 'BY'], // Regensburg
    ['63739', 'BY'], // Aschaffenburg
    ['70173', 'BW'], // Stuttgart
    ['79098', 'BW'], // Freiburg
    ['69117', 'BW'], // Heidelberg
    ['88045', 'BW'], // Friedrichshafen
  ])('%s → %s', (plz, region) => {
    expect(plzRegion(plz)).toBe(region);
    expect(plzHint(plz)).toBeNull();
  });
  it('gibt für andere PLZ einen Hinweis, aber keinen Fehler', () => {
    expect(plzRegion('10115')).toBe('other');
    expect(plzHint('10115')).toMatch(/nicht in Bayern oder Baden-Württemberg/);
    expect(validateGarden({ ...ok, plz: '10115' })).toEqual({});
  });
});

describe('toGarden', () => {
  it('wandelt Komma-Zahlen um und lässt leere PLZ weg', () => {
    const g = toGarden({ ...ok, widthM: '12,5' });
    expect(g.widthM).toBe(12.5);
    expect(g.plz).toBeUndefined();
    expect(g.id).toBeTruthy();
  });
});
