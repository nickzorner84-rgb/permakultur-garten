import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanPage } from '../pages/PlanPage';
import { StandortPage } from '../pages/StandortPage';
import { loadState, saveState } from '../garden/storage';

const garden = { id: 'g1', name: 'Hausgarten', widthM: 10, lengthM: 8, createdAt: '2026-12-13T00:00:00Z' };

beforeEach(() => saveState({ gardens: [garden], activeId: 'g1' }));

const beds = () => loadState().gardens[0].beds ?? [];

describe('Beete einzeichnen (US-1.3)', () => {
  it('legt ein Beet an und zeigt die Maße in m', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    expect(screen.getByRole('button', { name: 'Beet 1, 2 × 1 m' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Beet Beet 1' })).toHaveTextContent('2 × 1 m · 2 m²');
    expect(beds()[0].rect).toEqual({ x: 0, y: 0, w: 2, h: 1 });
  });

  it('zeichnet ein Beet per Ziehen mit Finger oder Maus', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    const svg = screen.getByRole('group', { name: /Gartenplan/ });
    // 10 × 8 m auf 500 × 400 px abgebildet: 50 px pro Meter
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 400, right: 500, bottom: 400, x: 0, y: 0, toJSON: () => ({}) });
    await user.click(screen.getByRole('button', { name: 'Beet zeichnen' }));
    const area = svg.querySelector('.outline-area')!;
    fireEvent.pointerDown(area, { clientX: 55, clientY: 52, pointerId: 1 });
    fireEvent.pointerMove(svg, { clientX: 210, clientY: 130, pointerId: 1 });
    fireEvent.pointerUp(svg, { clientX: 210, clientY: 130, pointerId: 1 });
    // 1,1 m → 1 m; 4,2 m → 4 m; 1,04 m → 1 m; 2,6 m → 2,5 m
    expect(beds()[0].rect).toEqual({ x: 1, y: 1, w: 3, h: 1.5 });
    expect(screen.getByRole('button', { name: 'Beet 1, 3 × 1,5 m' })).toBeInTheDocument();
  });

  it('verschiebt ein Beet am Raster', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    const svg = screen.getByRole('group', { name: /Gartenplan/ });
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 400, right: 500, bottom: 400, x: 0, y: 0, toJSON: () => ({}) });
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    const bedRect = screen.getByRole('button', { name: /Beet 1/ }).querySelector('.bed-rect')!;
    fireEvent.pointerDown(bedRect, { clientX: 25, clientY: 25, pointerId: 1 });
    fireEvent.pointerMove(svg, { clientX: 25 + 160, clientY: 25 + 60, pointerId: 1 });
    fireEvent.pointerUp(svg, { pointerId: 1 });
    // 3,2 m → 3 m nach rechts, 1,2 m → 1 m nach unten
    expect(beds()[0].rect).toEqual({ x: 3, y: 1, w: 2, h: 1 });
  });

  it('ändert Größe über Eingabefelder und Tastatur, mit Einrasten auf 0,5 m', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    const w = screen.getByLabelText('Breite in m');
    fireEvent.change(w, { target: { value: '3.3' } });
    expect(beds()[0].rect?.w).toBe(3.5);
    const bed = screen.getByRole('button', { name: /Beet 1/ });
    bed.focus();
    await user.keyboard('{ArrowRight}{ArrowDown}{Shift>}{ArrowDown}{/Shift}');
    expect(beds()[0].rect).toEqual({ x: 0.5, y: 0.5, w: 3.5, h: 1.5 });
  });

  it('benennt ein Beet um', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    const name = screen.getByLabelText('Name', { selector: '.bed-panel input' });
    await user.clear(name);
    await user.type(name, 'Kräuterspirale{Enter}');
    expect(beds()[0].name).toBe('Kräuterspirale');
    expect(screen.getByRole('button', { name: /Kräuterspirale, 2 × 1 m/ })).toBeInTheDocument();
  });

  it('lässt Maße per Tastatur leeren und neu eintippen, auch mit Komma', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    const w = screen.getByLabelText('Breite in m');
    await user.clear(w);
    expect(w).toHaveValue('');
    await user.type(w, '3,5');
    expect(w).toHaveValue('3,5');
    expect(beds()[0].rect?.w).toBe(3.5);
    await user.tab();
    expect(w).toHaveValue('3,5');
  });

  it('behält den neuen Namen, wenn man danach auf den Plan tippt', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    const name = screen.getByLabelText('Name', { selector: '.bed-panel input' });
    await user.clear(name);
    await user.type(name, 'Salat');
    fireEvent.pointerDown(screen.getByRole('group', { name: /Gartenplan/ }));
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(beds()[0].name).toBe('Salat');
  });

  it('löscht ein Beet erst nach Rückfrage', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    await user.click(screen.getByRole('button', { name: 'Beet löschen' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Beet löschen?' });
    await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
    expect(beds()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Beet löschen' }));
    await user.click(screen.getByRole('button', { name: 'Ja, löschen' }));
    expect(beds()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /Beet 1/ })).toBeNull();
  });

  it('zeichnet Beete von der Standort-Seite nachträglich ein und teilt sie mit ihr', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<StandortPage />);
    await user.type(screen.getByLabelText('Neues Beet'), 'Hochbeet');
    await user.click(screen.getByRole('button', { name: 'Beet hinzufügen' }));
    unmount();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Hochbeet einzeichnen' }));
    expect(screen.getByRole('button', { name: 'Hochbeet, 2 × 1 m' })).toBeInTheDocument();
    expect(beds()[0].rect).toBeDefined();
  });
});

describe('Feste Elemente und Nordpfeil (US-1.4)', () => {
  const features = () => loadState().gardens[0].features ?? [];

  it('zeichnet Gebäude, Mauer/Zaun, Hecke und Baum mit Pflicht-Höhe ein', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    await user.click(screen.getByRole('button', { name: 'Element hinzufügen' }));
    const form = screen.getByRole('form', { name: 'Element hinzufügen' });
    for (const art of ['Gebäude', 'Mauer/Zaun', 'Hecke', 'Baum']) expect(within(form).getByRole('radio', { name: art })).toBeInTheDocument();

    // ohne Höhe geht es nicht
    await user.click(within(form).getByRole('button', { name: 'Einzeichnen' }));
    expect(within(form).getByText('Bitte gib die Höhe in m an.')).toBeInTheDocument();
    expect(features()).toHaveLength(0);

    await user.click(within(form).getByRole('radio', { name: 'Baum' }));
    await user.type(within(form).getByLabelText('Höhe in m (Pflicht)'), '8,5');
    await user.type(within(form).getByLabelText('Name (freiwillig)'), 'Walnuss');
    await user.click(within(form).getByRole('button', { name: 'Einzeichnen' }));

    expect(features()).toEqual([expect.objectContaining({ type: 'baum', name: 'Walnuss', heightM: 8.5, rect: { x: 0, y: 0, w: 3, h: 3 } })]);
    expect(screen.getByRole('button', { name: 'Walnuss (Baum), 8,5 m hoch' })).toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Element Walnuss' });

    // Höhe ändern; leere Höhe wird nicht gespeichert
    const height = within(panel).getByLabelText('Höhe in m (Pflicht)');
    await user.clear(height);
    expect(within(panel).getByText('Bitte gib die Höhe in m an.')).toBeInTheDocument();
    expect(features()[0].heightM).toBe(8.5);
    await user.type(height, '12');
    expect(features()[0].heightM).toBe(12);

    // löschen mit Rückfrage
    await user.click(within(panel).getByRole('button', { name: 'Element löschen' }));
    await user.click(screen.getByRole('button', { name: 'Ja, löschen' }));
    expect(features()).toHaveLength(0);
  });

  it('verschiebt ein Element per Tastatur', async () => {
    saveState({ gardens: [{ ...garden, features: [{ id: 'f1', type: 'gebaeude', heightM: 6, rect: { x: 0, y: 0, w: 4, h: 3 } }] }], activeId: 'g1' });
    const user = userEvent.setup();
    render(<PlanPage />);
    screen.getByRole('button', { name: 'Gebäude, 6 m hoch' }).focus();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    expect(features()[0].rect).toEqual({ x: 0.5, y: 0.5, w: 4, h: 3 });
  });

  it('zeigt den Nordpfeil und dreht ihn', async () => {
    const user = userEvent.setup();
    render(<PlanPage />);
    const ctl = screen.getByRole('group', { name: 'Nordpfeil' });
    expect(within(ctl).getByText('Norden oben')).toBeInTheDocument();
    expect(document.querySelector('.plan .north-arrow')).not.toBeNull();
    await user.click(within(ctl).getByRole('button', { name: /im Uhrzeigersinn drehen/ }));
    await user.click(within(ctl).getByRole('button', { name: /im Uhrzeigersinn drehen/ }));
    expect(loadState().gardens[0].northDeg).toBe(30);
    expect(within(ctl).getByText('Norden 30° rechts von oben')).toBeInTheDocument();
    expect(document.querySelector('.plan .north-arrow')!.getAttribute('transform')).toContain('rotate(30)');
    await user.click(within(ctl).getByRole('button', { name: /gegen den Uhrzeigersinn/ }));
    await user.click(within(ctl).getByRole('button', { name: /gegen den Uhrzeigersinn/ }));
    await user.click(within(ctl).getByRole('button', { name: /gegen den Uhrzeigersinn/ }));
    expect(loadState().gardens[0].northDeg).toBe(345);
    expect(within(ctl).getByText('Norden 15° links von oben')).toBeInTheDocument();
  });
});
