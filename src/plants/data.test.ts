import { describe, expect, it } from 'vitest';
import { PLANTS } from './data';
import { unsourcedFields } from './validate';

describe('Erste 30 Gemüse und Kräuter (US-2.2)', () => {
  it('enthält mindestens 30 Arten aus Gemüse und Kräutern', () => {
    expect(PLANTS.length).toBeGreaterThanOrEqual(30);
    expect(PLANTS.filter((p) => p.category === 'gemuese').length).toBeGreaterThanOrEqual(20);
    expect(PLANTS.filter((p) => p.category === 'kraeuter').length).toBeGreaterThanOrEqual(5);
  });

  it('jeder Eintrag hat eine Quelle mit Link, die Abstände und Monate belegt', () => {
    for (const p of PLANTS.filter((x) => x.category !== 'beerenstrauch')) {
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      expect(p.sources.every((s) => s.url), p.id).toBe(true);
      const missing = unsourcedFields(p);
      expect(missing, p.id).not.toContain('spacingCm');
      expect(missing, p.id).not.toContain('months');
    }
  });

  it('kennzeichnet nicht belegte Felder als Erfahrungswert', () => {
    const tomate = PLANTS.find((p) => p.id === 'tomate')!;
    expect(unsourcedFields(tomate)).toContain('ph');
    expect(unsourcedFields(tomate)).not.toContain('feeder');
  });
});

describe('Beerensträucher (US-2.5)', () => {
  const berries = PLANTS.filter((p) => p.category === 'beerenstrauch');
  it('enthält mindestens 12 Beerensträucher, alle mehrjährig', () => {
    expect(berries.length).toBeGreaterThanOrEqual(12);
    for (const id of ['johannisbeere-rot', 'stachelbeere', 'himbeere', 'brombeere', 'heidelbeere', 'jostabeere', 'aronia', 'haskap', 'felsenbirne', 'holunder', 'kiwibeere', 'sanddorn'])
      expect(berries.map((p) => p.id)).toContain(id);
    expect(berries.every((p) => p.lifecycle === 'mehrjaehrig')).toBe(true);
  });
  it('jeder Strauch hat eine Quelle mit Link; ohne Beleg nur die Felsenbirne', () => {
    for (const p of berries) expect(p.sources.every((s) => s.url), p.id).toBe(true);
    const ohneBeleg = berries.filter((p) => !p.sources.some((s) => s.role !== 'gegenpruefung')).map((p) => p.id);
    expect(ohneBeleg).toEqual(['felsenbirne']);
  });

  it('Heidelbeere braucht sauren Boden (LWG 3163)', () => {
    const h = berries.find((p) => p.id === 'heidelbeere')!;
    expect(h.ph).toEqual({ min: 4, max: 5 });
  });
});
