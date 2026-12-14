import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlantsPage } from './PlantsPage';
import { PLANTS } from '../plants/data';

describe('Pflanzenliste (US-2.3)', () => {
  it('zeigt alle Pflanzen, filtert und setzt zurück', async () => {
    const user = userEvent.setup();
    render(<PlantsPage />);
    const list = () => screen.getByRole('list', { name: 'Pflanzen' });
    expect(list().children).toHaveLength(PLANTS.length);

    await user.type(screen.getByLabelText('Suchen'), 'sal');
    expect(within(list()).getByRole('heading', { name: 'Kopfsalat' })).toBeInTheDocument();
    expect(within(list()).getByRole('heading', { name: 'Feldsalat' })).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Kräuter' }));
    expect(screen.getByRole('status')).toHaveTextContent(new RegExp(`^2 von ${PLANTS.length} Pflanzen$`));
    // Salbei und Rosmarin (Salvia rosmarinus)
    expect(within(list()).getByRole('heading', { name: 'Rosmarin' })).toBeInTheDocument();
    expect(within(list()).getByRole('heading', { name: 'Salbei' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }));
    expect(screen.getByLabelText('Suchen')).toHaveValue('');
    expect(screen.getByRole('checkbox', { name: 'Kräuter' })).not.toBeChecked();
    expect(list().children).toHaveLength(PLANTS.length);
  });

  it('meldet, wenn nichts passt', async () => {
    const user = userEvent.setup();
    render(<PlantsPage />);
    await user.type(screen.getByLabelText('Suchen'), 'Bananenpalme');
    expect(screen.getByText(/Keine Pflanze passt/)).toBeInTheDocument();
  });

  it('zeigt Standortwerte mit Belegen, Erfahrungswerten und Gegenprüfung (US-2.8)', async () => {
    const user = userEvent.setup();
    render(<PlantsPage />);
    await user.type(screen.getByLabelText('Suchen'), 'Thymian');
    const card = screen.getByRole('article', { name: 'Thymian' });
    expect(within(card).getByText('pH-Wert').nextSibling).toHaveTextContent(/6,5–8.*Erfahrungswert/);
    expect(within(card).getByText('Winterhärte').nextSibling).toHaveTextContent('bis −15 °C');
    expect(within(card).getByText('Winterhärte').nextSibling).not.toHaveTextContent('Erfahrungswert');
    await user.click(within(card).getByText(/^Quellen/));
    expect(within(card).getByRole('link', { name: /Merkblatt 2166/ })).toHaveAttribute('href', expect.stringContaining('lwg.bayern.de'));
    expect(within(card).getByText(/EcoCrop nennt als Optimum 5,5–6,5/)).toBeInTheDocument();
  });
});
