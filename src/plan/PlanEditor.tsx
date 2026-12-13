import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';
import { nextBedName, newBed, type Bed } from '../beds/model';
import { GRID, clampRect, findFreeSpot, fmtM, moveRect, rectFromPoints, resizeRect, snap, type Point, type Rect } from '../beds/geometry';
import { layoutPlantings } from '../beds/planting';
import { PLANTS } from '../plants/data';

interface Props {
  gardenW: number;
  gardenL: number;
  beds: Bed[];
  onChange: (beds: Bed[]) => void;
}

type Drag =
  | { kind: 'draw'; start: Point }
  | { kind: 'move' | 'resize'; id: string; start: Point; orig: Rect };

const DEFAULT_SIZE = { w: 2, h: 1 };

/**
 * Gartenplan mit Beeten (US-1.3): Beete per Finger oder Maus aufziehen,
 * verschieben und an der Ecke vergrößern; Raster 0,5 m.
 */
export function PlanEditor({ gardenW: gw, gardenL: gl, beds, onChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Bed[]>(beds);
  const [drawRect, setDrawRect] = useState<Rect | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const drag = useRef<Drag | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Änderungen von außen übernehmen, solange nicht gezogen wird
  useEffect(() => {
    if (!drag.current) setDraft(beds);
  }, [beds]);

  const placed = draft.filter((b) => b.rect);
  const unplaced = draft.filter((b) => !b.rect);
  const selected = draft.find((b) => b.id === selectedId) ?? null;

  const commit = (next: Bed[]) => {
    setDraft(next);
    onChange(next);
  };
  const updateBed = (id: string, patch: Partial<Bed>) => commit(draft.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const toMeters = (e: { clientX: number; clientY: number }): Point => {
    const svg = svgRef.current!;
    const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
    if (ctm && typeof svg.createSVGPoint === 'function') {
      const p = svg.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      const m = p.matrixTransform(ctm.inverse());
      return { x: m.x, y: m.y };
    }
    const box = svg.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * gw, y: ((e.clientY - box.top) / box.height) * gl };
  };

  const capture = (e: PointerEvent) => {
    const el = svgRef.current as (SVGSVGElement & { setPointerCapture?: (id: number) => void }) | null;
    try {
      el?.setPointerCapture?.(e.pointerId);
    } catch {
      /* nicht überall verfügbar */
    }
  };

  const onBackgroundDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawMode) {
      setSelectedId(null);
      return;
    }
    e.preventDefault();
    capture(e);
    const start = toMeters(e);
    drag.current = { kind: 'draw', start };
    setDrawRect(rectFromPoints(start, start, gw, gl));
  };

  const onBedDown = (e: PointerEvent, bed: Bed, kind: 'move' | 'resize') => {
    if (!bed.rect) return;
    e.stopPropagation();
    e.preventDefault();
    capture(e);
    setSelectedId(bed.id);
    drag.current = { kind, id: bed.id, start: toMeters(e), orig: bed.rect };
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toMeters(e);
    if (d.kind === 'draw') {
      setDrawRect(rectFromPoints(d.start, p, gw, gl));
      return;
    }
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    const rect = d.kind === 'move' ? moveRect(d.orig, dx, dy, gw, gl) : resizeRect(d.orig, dx, dy, gw, gl);
    setDraft((cur) => cur.map((b) => (b.id === d.id ? { ...b, rect } : b)));
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.kind === 'draw') {
      let rect = drawRect;
      setDrawRect(null);
      if (!rect) return;
      // Antippen ohne Ziehen: Standardbeet an dieser Stelle
      if (rect.w <= GRID && rect.h <= GRID) rect = clampRect({ x: rect.x, y: rect.y, ...DEFAULT_SIZE }, gw, gl);
      const bed = newBed(nextBedName(draftRef.current), rect);
      commit([...draftRef.current, bed]);
      setSelectedId(bed.id);
      setDrawMode(false);
      return;
    }
    commit(draftRef.current);
  };

  const addBed = () => {
    const rect = findFreeSpot(DEFAULT_SIZE, placed.map((b) => b.rect!), gw, gl);
    const bed = newBed(nextBedName(draft), rect);
    commit([...draft, bed]);
    setSelectedId(bed.id);
  };

  const placeExisting = (bed: Bed) => {
    updateBed(bed.id, { rect: findFreeSpot(DEFAULT_SIZE, placed.map((b) => b.rect!), gw, gl) });
    setSelectedId(bed.id);
  };

  const onBedKey = (e: KeyboardEvent, bed: Bed) => {
    if (!bed.rect) return;
    const step = GRID;
    const keys: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (keys[e.key]) {
      e.preventDefault();
      const [dx, dy] = keys[e.key];
      const rect = e.shiftKey ? resizeRect(bed.rect, dx, dy, gw, gl) : moveRect(bed.rect, dx, dy, gw, gl);
      updateBed(bed.id, { rect });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedId(bed.id);
    }
  };

  const base = Math.max(gw, gl);
  const fs = Math.min(Math.max(base / 32, 0.25), 3);
  const gridStep = base > 60 ? 10 : base > 25 ? 1 : GRID;
  const lines: ReactElement[] = [];
  for (let x = gridStep; x < gw; x += gridStep)
    lines.push(<line key={`x${x}`} x1={x} y1={0} x2={x} y2={gl} className={Number.isInteger(x) ? 'grid-major' : undefined} />);
  for (let y = gridStep; y < gl; y += gridStep)
    lines.push(<line key={`y${y}`} x1={0} y1={y} x2={gw} y2={y} className={Number.isInteger(y) ? 'grid-major' : undefined} />);

  return (
    <div className="plan-layout">
      <div className="card plan-card">
        <div className="plan-toolbar">
          <span className="muted small">Norden oben · Raster {fmtM(GRID)} m</span>
          <div className="actions">
            <button type="button" className={`btn${drawMode ? ' primary' : ''}`} aria-pressed={drawMode} onClick={() => setDrawMode((m) => !m)}>
              {drawMode ? 'Ziehen zum Zeichnen …' : 'Beet zeichnen'}
            </button>
            <button type="button" className="btn" onClick={addBed}>Beet hinzufügen</button>
          </div>
        </div>
        <svg
          ref={svgRef}
          className={`outline plan${drawMode ? ' is-drawing' : ''}`}
          viewBox={`0 0 ${gw} ${gl}`}
          role="group"
          aria-label={`Gartenplan ${fmtM(gw)} mal ${fmtM(gl)} Meter`}
          style={{ aspectRatio: `${gw} / ${gl}`, maxWidth: `calc(70vh * ${gw / gl})` }}
          onPointerDown={onBackgroundDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <rect x={0} y={0} width={gw} height={gl} className="outline-area" />
          <g className="outline-grid" pointerEvents="none">{lines}</g>
          {placed.map((b) => {
            const r = b.rect!;
            const isSel = b.id === selectedId;
            const h = Math.min(fs * 1.6, r.w / 3, r.h / 3);
            return (
              <g
                key={b.id}
                className={`bed${isSel ? ' is-selected' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${b.name}, ${fmtM(r.w)} × ${fmtM(r.h)} m`}
                aria-pressed={isSel}
                onKeyDown={(e) => onBedKey(e, b)}
                onFocus={() => setSelectedId(b.id)}
              >
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={Math.min(0.15, r.w / 6)} className="bed-rect" onPointerDown={(e) => onBedDown(e, b, 'move')} />
                <text x={r.x + r.w / 2} y={r.y + r.h / 2} fontSize={Math.min(fs, r.h / 2.4, r.w / 4)} className="bed-label" pointerEvents="none">
                  <tspan x={r.x + r.w / 2} dy="-0.2em">{b.name}</tspan>
                  <tspan x={r.x + r.w / 2} dy="1.2em" className="bed-dims">{fmtM(r.w)} × {fmtM(r.h)} m</tspan>
                </text>
                {isSel && (
                  <rect
                    x={r.x + r.w - h / 2}
                    y={r.y + r.h - h / 2}
                    width={h}
                    height={h}
                    className="bed-handle"
                    aria-hidden="true"
                    onPointerDown={(e) => onBedDown(e, b, 'resize')}
                  />
                )}
              </g>
            );
          })}
          {drawRect && <rect x={drawRect.x} y={drawRect.y} width={drawRect.w} height={drawRect.h} className="draw-rect" pointerEvents="none" />}
        </svg>
        <p className="muted small">
          Beet antippen und ziehen zum Verschieben, Ecke unten rechts zum Vergrößern. Mit der Tastatur: Pfeiltasten verschieben, Umschalt + Pfeiltasten ändern die Größe.
        </p>
        {unplaced.length > 0 && (
          <div className="unplaced">
            <span className="muted small">Noch nicht eingezeichnet:</span>
            {unplaced.map((b) => (
              <button key={b.id} type="button" className="btn small-btn" onClick={() => placeExisting(b)}>
                {b.name} einzeichnen
              </button>
            ))}
          </div>
        )}
      </div>
      {selected?.rect && (
        <BedPanel
          key={selected.id}
          bed={selected}
          others={draft.filter((b) => b.id !== selected.id)}
          gw={gw}
          gl={gl}
          onChange={(patch) => updateBed(selected.id, patch)}
          onDelete={() => {
            commit(draft.filter((b) => b.id !== selected.id));
            setSelectedId(null);
          }}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

interface PanelProps {
  bed: Bed;
  others: Bed[];
  gw: number;
  gl: number;
  onChange: (patch: Partial<Bed>) => void;
  onDelete: () => void;
  onClose: () => void;
}

function BedPanel({ bed, others, gw, gl, onChange, onDelete, onClose }: PanelProps) {
  const id = useId();
  const r = bed.rect!;
  const [name, setName] = useState(bed.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const saveName = () => {
    const n = name.trim();
    if (!n) return setNameError('Bitte gib dem Beet einen Namen.');
    if (others.some((b) => b.name.toLowerCase() === n.toLowerCase())) return setNameError('Ein Beet mit diesem Namen gibt es schon.');
    setNameError(null);
    if (n !== bed.name) onChange({ name: n });
  };

  const num = (key: keyof Rect, label: string) => (
    <NumField
      id={`${id}-${key}`}
      label={label}
      value={r[key]}
      min={key === 'w' || key === 'h' ? GRID : 0}
      onCommit={(v) => onChange({ rect: clampRect({ ...r, [key]: snap(v) }, gw, gl) })}
    />
  );

  return (
    <aside className="card bed-panel" aria-label={`Beet ${bed.name}`}>
      <div className="page-head">
        <h2>{bed.name}</h2>
        <button type="button" className="term-close" aria-label="Auswahl schließen" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <p className="muted">
        {fmtM(r.w)} × {fmtM(r.h)} m · {fmtM(r.w * r.h)} m²
      </p>
      <div className="field">
        <label className="field-label" htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            // gleich speichern, wenn gültig: das Feld verschwindet beim Tippen auf den Plan ohne Blur
            const n = e.target.value.trim();
            if (n && !others.some((b) => b.name.toLowerCase() === n.toLowerCase())) {
              setNameError(null);
              if (n !== bed.name) onChange({ name: n });
            }
          }}
          onBlur={saveName}
          onKeyDown={(e) => e.key === 'Enter' && saveName()}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${id}-name-err` : undefined}
        />
        {nameError && <span id={`${id}-name-err`} className="field-error">{nameError}</span>}
      </div>
      <div className="field-row">
        {num('w', 'Breite in m')}
        {num('h', 'Länge in m')}
      </div>
      <div className="field-row">
        {num('x', 'Abstand von West in m')}
        {num('y', 'Abstand von Nord in m')}
      </div>
      <PlantingSummary bed={bed} />
      <a className="btn link-btn" href={`#/beet/${encodeURIComponent(bed.id)}`}>{bed.plantings?.length ? 'Bepflanzung ändern' : 'Passende Pflanzen'}</a>
      {confirmDelete ? (
        <div className="confirm" role="alertdialog" aria-label="Beet löschen?">
          <p>„{bed.name}“ wirklich löschen? Licht- und Bodenangaben gehen dabei verloren.</p>
          <div className="actions">
            <button type="button" className="btn danger" onClick={onDelete}>Ja, löschen</button>
            <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>Abbrechen</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn" onClick={() => setConfirmDelete(true)}>Beet löschen</button>
      )}
    </aside>
  );
}

interface NumFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  onCommit: (v: number) => void;
}

/**
 * Zahlenfeld in Metern mit eigenem Eingabetext: Leeren und Neutippen
 * (auch mit Komma) springt nicht sofort auf den Mindestwert.
 */
function NumField({ id, label, value, min, onCommit }: NumFieldProps) {
  const [text, setText] = useState(fmtM(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(fmtM(value));
  }, [value, focused]);

  const parse = (t: string) => {
    const v = Number(t.trim().replace(',', '.'));
    return t.trim() !== '' && Number.isFinite(v) ? v : null;
  };

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          setText(e.target.value);
          const v = parse(e.target.value);
          if (v !== null && v >= min) onCommit(v);
        }}
        onBlur={() => {
          setFocused(false);
          setText(fmtM(value));
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
    </div>
  );
}

function PlantingSummary({ bed }: { bed: Bed }) {
  const layout = layoutPlantings(bed, PLANTS);
  if (!layout || layout.length === 0) return null;
  return (
    <p className="small">
      <strong>Im Beet:</strong> {layout.map((l) => `${l.plant.nameDe} (${l.count})`).join(', ')}
    </p>
  );
}
