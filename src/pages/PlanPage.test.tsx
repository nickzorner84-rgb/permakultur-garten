import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanPage } from './PlanPage';

beforeEach(() => localStorage.clear());

async function createGarden(plz = '79098') {
  const user = userEvent.setup();
  render(<PlanPage />);
  await user.type(screen.getByLabelText('Name'), 'Hausgarten Süd');
  await user.type(screen.getByLabelText(/Breite/), '12');
  await user.type(screen.getByLabelText(/Länge/), '8');
  if (plz) await user.type(screen.getByLabelText(/Postleitzahl/), plz);
  await user.click(screen.getByRole('button', { name: 'Garten anlegen' }));
  return user;
}

describe('Garten anlegen (US-1.2)', () => {
  it('legt einen Garten an und zeigt Maße und Fläche', async () => {
    await createGarden();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hausgarten Süd');
    expect(screen.getByText(/12 × 8 m · 96 m²/)).toBeInTheDocument();
    expect(screen.getByText(/Baden-Württemberg/)).toBeInTheDocument();
  });

  it('zeigt Fehler bei fehlenden Pflichtfeldern und legt nichts an', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Garten anlegen' }));
    expect(screen.getByText('Bitte gib deinem Garten einen Namen.')).toBeInTheDocument();
    expect(screen.getAllByText('Bitte eine Zahl in Metern eingeben.')).toHaveLength(2);
    expect(localStorage.length).toBe(0);
  });

  it('zeigt einen Hinweis bei PLZ außerhalb von BY/BW, erlaubt sie aber', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.type(screen.getByLabelText(/Postleitzahl/), '10115');
    expect(screen.getByRole('status')).toHaveTextContent(/nicht in Bayern oder Baden-Württemberg/);
    await user.type(screen.getByLabelText('Name'), 'Berlin');
    await user.type(screen.getByLabelText(/Breite/), '5');
    await user.type(screen.getByLabelText(/Länge/), '5');
    await user.click(screen.getByRole('button', { name: 'Garten anlegen' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Berlin');
  });

  it('bleibt nach Schließen und Neustart erhalten', async () => {
    await createGarden();
    const { unmount } = render(<div />);
    unmount();
    document.body.innerHTML = '';
    render(<PlanPage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hausgarten Süd');
  });

  it('lässt sich bearbeiten', async () => {
    const user = await createGarden();
    await user.click(screen.getByRole('button', { name: 'Bearbeiten' }));
    const width = screen.getByLabelText(/Breite/);
    await user.clear(width);
    await user.type(width, '20');
    await user.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(screen.getByText(/20 × 8 m · 160 m²/)).toBeInTheDocument();
  });
});
