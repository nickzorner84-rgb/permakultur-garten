import { describe, expect, it } from 'vitest';
import { effectiveSoil, soilSummary, stripEmpty } from './soil';

describe('Boden: Gartenwert und Beetwert', () => {
  it('nimmt den Gartenwert, wenn das Beet nichts angibt', () => {
    expect(effectiveSoil({ type: 'lehmig', humus: 'mittel' }, undefined)).toEqual({ type: 'lehmig', humus: 'mittel' });
  });
  it('überschreibt nur die Felder, die das Beet angibt', () => {
    expect(effectiveSoil({ type: 'lehmig', humus: 'mittel', moisture: 'frisch' }, { humus: 'hoch' })).toEqual({
      type: 'lehmig',
      humus: 'hoch',
      moisture: 'frisch',
    });
  });
  it('entfernt leere Felder', () => {
    expect(stripEmpty({ type: undefined, humus: 'gering' })).toEqual({ humus: 'gering' });
  });
  it('fasst den Boden kurz zusammen', () => {
    expect(soilSummary({ type: 'sandig', moisture: 'trocken', humus: 'gering' })).toBe('sandig, trocken, Humus gering');
    expect(soilSummary({})).toBe('Boden noch nicht erfasst');
  });
});
