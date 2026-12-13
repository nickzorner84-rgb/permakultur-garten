import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StandortPage } from './StandortPage';
import { saveState } from '../garden/storage';

const garden = { id: 'g1', name: 'Hausgarten', widthM: 12, lengthM: 8, createdAt: '2026-12-13T00:00:00Z' };

beforeEach(() => {
  saveState({ gardens: [garden], activeId: 'g1' });
});

async function addBed(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByLabelText('Neues Beet'), name);
  await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
}

describe('Lichtwert je Beet (US-4.1)', () => {
  it('erklärt die drei Lichtwerte mit Stunden', () => {
    render(<StandortPage />);
    expect(screen.getByText(/mindestens 6 Stunden direkte Sonne/, { selector: 'li span' })).toBeInTheDocument();
    expect(screen.getByText(/3 bis 6 Stunden direkte Sonne/, { selector: 'li span' })).toBeInTheDocument();
    expect(screen.getByText(/weniger als 3 Stunden direkte Sonne/, { selector: 'li span' })).toBeInTheDocument();
  });

  it('legt ein Beet an und speichert den gewählten Lichtwert dauerhaft', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<StandortPage />);
    await addBed(user, 'Gemüsebeet Süd');
    const group = screen.getByRole('group', { name: /Gemüsebeet Süd/ });
    expect(group).toHaveTextContent('noch nicht festgelegt');
    await user.click(within(group).getByRole('radio', { name: /Halbschatten/ }));
    expect(within(group).getByRole('radio', { name: /Halbschatten/ })).toBeChecked();

    unmount();
    render(<StandortPage />);
    const again = screen.getByRole('group', { name: /Gemüsebeet Süd/ });
    expect(within(again).getByRole('radio', { name: /Halbschatten/ })).toBeChecked();
  });

  it('hält Lichtwerte je Beet getrennt', async () => {
    const user = userEvent.setup();
    render(<StandortPage />);
    await addBed(user, 'Beet A');
    await addBed(user, 'Beet B');
    await user.click(within(screen.getByRole('group', { name: /Beet A/ })).getByRole('radio', { name: /^Sonne/ }));
    await user.click(within(screen.getByRole('group', { name: /Beet B/ })).getByRole('radio', { name: /^Schatten/ }));
    expect(within(screen.getByRole('group', { name: /Beet A/ })).getByRole('radio', { name: /^Sonne/ })).toBeChecked();
    expect(within(screen.getByRole('group', { name: /Beet B/ })).getByRole('radio', { name: /^Schatten/ })).toBeChecked();
  });

  it('verlangt einen eindeutigen Beetnamen', async () => {
    const user = userEvent.setup();
    render(<StandortPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    expect(screen.getByText('Bitte gib dem Beet einen Namen.')).toBeInTheDocument();
    await addBed(user, 'Kräuter');
    await addBed(user, 'kräuter');
    expect(screen.getByText('Ein Beet mit diesem Namen gibt es schon.')).toBeInTheDocument();
  });

  it('verweist ohne Garten auf das Anlegen', () => {
    localStorage.clear();
    render(<StandortPage />);
    expect(screen.getByRole('link', { name: 'Garten anlegen' })).toHaveAttribute('href', '#/plan');
  });
});
