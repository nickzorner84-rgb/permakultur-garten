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
    for (const p of PLANTS) {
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
