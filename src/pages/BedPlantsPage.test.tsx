import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { saveState } from '../garden/storage';

function seed() {
  saveState({
    activeId: 'g1',
    gardens: [
      {
        id: 'g1', name: 'Hausgarten', widthM: 10, lengthM: 20, createdAt: '2026-12-13',
        soil: { type: 'lehmig', ph: 6.5 },
        beds: [{ id: 'b1', name: 'Schattenbeet', light: 'halbschatten' }],
      },
    ],
  });
}

describe('Seite Pflanzen je Beet (US-6.1)', () => {
  it('zeigt sortierte Vorschläge mit Begründung', () => {
    seed();
    window.location.hash = '#/beet/b1';
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Pflanzen für Schattenbeet' })).toBeInTheDocument();
    const gut = screen.getByRole('list', { name: 'Passt gut' });
    expect(within(gut).getByText(/Kopfsalat verträgt Halbschatten/)).toBeInTheDocument();
    const nicht = screen.getByRole('list', { name: 'Passt nicht' });
    expect(within(nicht).getByText('Passt nicht: Tomate braucht volle Sonne, das Beet hat Halbschatten.')).toBeInTheDocument();
  });

  it('meldet ein unbekanntes Beet', () => {
    seed();
    window.location.hash = '#/beet/gibtsnicht';
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Beet nicht gefunden' })).toBeInTheDocument();
  });
});
