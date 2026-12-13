import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { App } from './App';
import { parseHash } from './routes';

describe('App-Grundgerüst', () => {
  it('zeigt die Hauptnavigation mit allen Bereichen', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    for (const label of ['Gartenplan', 'Pflanzenlexikon', 'Standort', 'Glossar']) {
      expect(nav).toHaveTextContent(label);
    }
  });

  it('startet auf dem Gartenplan', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: 'Gartenplan' })).toHaveAttribute('aria-current', 'page');
  });

  it('wechselt die Seite über den Hash', async () => {
    render(<App />);
    await act(async () => {
      window.location.hash = '#/glossar';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Glossar');
  });
});

describe('parseHash', () => {
  it('fällt bei unbekannten Pfaden auf den Gartenplan zurück', () => {
    expect(parseHash('#/unbekannt')).toBe('plan');
    expect(parseHash('')).toBe('plan');
    expect(parseHash('#/standort')).toBe('standort');
  });
});
