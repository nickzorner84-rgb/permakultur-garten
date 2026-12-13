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

describe('Pflanzen ins Beet setzen (US-6.2)', () => {
  it('setzt per Antippen und rechnet Anzahl aus der Beetgröße', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const { loadState } = await import('../garden/storage');
    saveState({
      activeId: 'g1',
      gardens: [{ id: 'g1', name: 'G', widthM: 10, lengthM: 20, createdAt: '2026-12-13', beds: [{ id: 'b1', name: 'Salatbeet', light: 'halbschatten', rect: { x: 0, y: 0, w: 1.2, h: 2 } }] }],
    });
    window.location.hash = '#/beet/b1';
    const user = userEvent.setup();
    render(<App />);
    const inBed = () => screen.getByLabelText('Im Beet');
    expect(within(inBed()).getByText(/Noch leer/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kopfsalat ins Beet setzen' }));
    expect(within(inBed()).getByText('32 Pflanzen: 4 Reihen à 8, Abstand 30 × 25 cm, Fläche 1,2 × 2 m')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kopfsalat ist im Beet' })).toBeDisabled();
    expect(loadState().gardens[0].beds![0].plantings).toEqual([{ plantId: 'kopfsalat' }]);

    await user.click(screen.getByRole('button', { name: 'Radieschen ins Beet setzen' }));
    expect(within(inBed()).getByText(/^16 Pflanzen: 4 Reihen à 4/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kopfsalat aus dem Beet nehmen' }));
    expect(loadState().gardens[0].beds![0].plantings).toEqual([{ plantId: 'radieschen' }]);
  });

  it('ohne eingezeichnetes Beet bittet die Seite ums Einzeichnen', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    seed();
    window.location.hash = '#/beet/b1';
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Kopfsalat ins Beet setzen' }));
    expect(screen.getByText(/Zeichne das Beet im/)).toBeInTheDocument();
  });
});
