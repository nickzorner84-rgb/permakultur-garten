import { describe, expect, it } from 'vitest';
import { PLANTS } from './data';
import { TEST_PLANTS } from './fixtures';
import { unsourcedFields, validatePlant, validatePlants } from './validate';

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

describe('Belege und Gegenprüfung (US-2.8)', () => {
  it('Gegenprüfung zählt nicht als Beleg', () => {
    const tomate = PLANTS.find((p) => p.id === 'tomate')!;
    expect(tomate.sources.some((s) => s.role === 'gegenpruefung' && s.fields?.includes('ph'))).toBe(true);
    expect(unsourcedFields(tomate)).toContain('ph');
    expect(unsourcedFields(tomate)).not.toContain('light');
    expect(unsourcedFields(tomate)).not.toContain('hardinessC');
  });

  it('jede Pflanze ist gegengeprüft oder als nicht prüfbar dokumentiert', () => {
    const ohne = PLANTS.filter((p) => !p.sources.some((s) => s.role === 'gegenpruefung')).map((p) => p.id);
    expect(ohne).toEqual(['feldsalat', 'jostabeere', 'haskap', 'holunder', 'kiwibeere']);
  });

  it('meldet eine falsche Rolle', () => {
    const p = structuredClone(PLANTS[0]);
    p.sources[0] = { ...p.sources[0], role: 'irgendwas' as never };
    expect(validatePlant(p).map((i) => i.path)).toContain('sources[0].role');
  });
});
