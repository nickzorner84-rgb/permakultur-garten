import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GLOSSARY, getEntry } from './data';
import { Term } from './Term';
import { App } from '../App';

const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])/).filter(Boolean).length;

describe('Glossar-Daten (US-3.1)', () => {
  it('enthält mindestens 40 Begriffe', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(40);
  });

  it('enthält die Startbegriffe aus dem Backlog', () => {
    for (const id of ['mischkultur', 'starkzehrer', 'mulch', 'gilde', 'halbschatten', 'ph-wert', 'humus', 'gruenduengung']) {
      expect(getEntry(id), id).toBeDefined();
    }
  });

  it('hat eindeutige IDs, gültige Querverweise und Kurztexte mit 1 bis 3 Sätzen', () => {
    const ids = new Set<string>();
    for (const e of GLOSSARY) {
      expect(ids.has(e.id), `doppelt: ${e.id}`).toBe(false);
      ids.add(e.id);
      const n = sentences(e.short);
      expect(n, `${e.id}: ${n} Sätze`).toBeGreaterThanOrEqual(1);
      expect(n, `${e.id}: ${n} Sätze`).toBeLessThanOrEqual(3);
    }
    for (const e of GLOSSARY) for (const r of e.related ?? []) expect(ids.has(r), `${e.id} → ${r}`).toBe(true);
  });
});

describe('Begriff antippen', () => {
  it('öffnet ein Fenster mit Kurz-Erklärung und Link zum vollen Eintrag', async () => {
    const user = userEvent.setup();
    render(<p>Ein Beet mit <Term id="mulch" /> abdecken.</p>);
    await user.click(screen.getByRole('button', { name: 'Mulch' }));
    const dialog = screen.getByRole('dialog', { name: 'Mulch' });
    expect(dialog).toHaveTextContent(getEntry('mulch')!.short);
    expect(screen.getByRole('link', { name: 'Mehr im Glossar' })).toHaveAttribute('href', '#/glossar/mulch');
  });

  it('schließt mit Escape, Schließen-Knopf und Tippen daneben', async () => {
    const user = userEvent.setup();
    render(<p>Text <Term id="humus" /> und mehr</p>);
    const btn = screen.getByRole('button', { name: 'Humus' });
    await user.click(btn);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(btn).toHaveFocus();

    await user.click(btn);
    await user.click(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(btn);
    await user.click(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('zeigt bei unbekannter ID nur den Text', () => {
    render(<p><Term id="gibtsnicht">Wort</Term></p>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Wort')).toBeInTheDocument();
  });

  it('führt über den Link zum Eintrag auf der Glossar-Seite', async () => {
    render(<App />);
    await act(async () => {
      window.location.hash = '#/glossar/gilde';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 2, name: 'Gilde' }).closest('.glossary-entry')).toHaveClass('is-selected');
  });
});

describe('Robustheit', () => {
  it('stürzt bei kaputter Adresse nicht ab', async () => {
    render(<App />);
    await act(async () => {
      window.location.hash = '#/glossar/%E0';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Glossar' })).toBeInTheDocument();
  });
});
