import { describe, expect, it } from 'vitest';
import { PLANTS } from './data';
import { TEST_PLANTS } from './fixtures';
import { validatePlant, validatePlants } from './validate';

const base = TEST_PLANTS[0];
const paths = (p: unknown) => validatePlant(p).map((i) => i.path);

describe('Pflanzenformat (US-2.1)', () => {
  it('akzeptiert die Testdaten', () => {
    expect(validatePlants(TEST_PLANTS)).toEqual([]);
  });

  it('alle Pflanzen der App entsprechen dem Format', () => {
    expect(validatePlants(PLANTS)).toEqual([]);
  });

  it('verlangt mindestens eine Quelle', () => {
    expect(paths({ ...base, sources: [] })).toContain('sources');
    expect(paths({ ...base, sources: [{ title: '' }] })).toContain('sources[0].title');
    expect(paths({ ...base, sources: [{ title: 'X', url: 'ftp://x' }] })).toContain('sources[0].url');
  });

  it('prüft Auswahlfelder', () => {
    expect(paths({ ...base, category: 'blume' })).toContain('category');
    expect(paths({ ...base, light: [] })).toContain('light');
    expect(paths({ ...base, light: ['sonne', 'sonne'] })).toContain('light');
    expect(paths({ ...base, feeder: 'vielfrass' })).toContain('feeder');
    expect(paths({ ...base, soil: { types: ['moor'], humus: 'mittel' } })).toContain('soil.types[0]');
  });

  it('prüft Bereiche und Monate', () => {
    expect(paths({ ...base, ph: { min: 7.5, max: 6 } })).toContain('ph');
    expect(paths({ ...base, ph: { min: 2, max: 6 } })).toContain('ph');
    expect(paths({ ...base, months: { ...base.months, harvest: [13] } })).toContain('months.harvest');
    expect(paths({ ...base, months: { harvest: [7] } })).toContain('months');
    expect(paths({ ...base, spacingCm: { inRow: 0 } })).toContain('spacingCm.inRow');
  });

  it('erkennt doppelte IDs und ungültige IDs', () => {
    expect(validatePlants([base, base]).map((i) => i.message)).toContain('ID doppelt vergeben');
    expect(paths({ ...base, id: 'Tomate Rot' })).toContain('id');
  });

  it('meldet fehlende Pflichtfelder', () => {
    const { nameBotanical: _n, ...rest } = base;
    expect(paths(rest)).toContain('nameBotanical');
  });
});
