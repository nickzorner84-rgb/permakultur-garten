import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type FormEvent, type ReactElement } from 'react';
import { nextBedName, newBed, type Bed } from '../beds/model';
import { GRID, clampRect, findFreeSpot, fmtM, moveRect, rectFromPoints, resizeRect, snap, type Point, type Rect } from '../beds/geometry';
import { layoutPlantings } from '../beds/planting';
import { PLANTS } from '../plants/data';
import { FEATURE_TYPES, featureLabel, featureName, heightError, newFeature, normDeg, northText, type Feature, type FeatureType } from './features';

interface Props {
  gardenW: number;
  gardenL: number;
  beds: Bed[];
  onChange: (beds: Bed[]) => void;
  /** feste Elemente (US-1.4) */
  features?: Feature[];
  onFeaturesChange?: (features: Feature[]) => void;
  /** Nordrichtung in Grad, 0 = oben */
  northDeg?: number;
  onNorthChange?: (deg: number) => void;
}

type Drag =
  | { kind: 'draw'; start: Point }
  | { kind: 'move' | 'resize'; id: string; start: Point; orig: Rect }
  | { kind: 'fmove' | 'fresize'; id: string; start: Point; orig: Rect };

const DEFAULT_SIZE = { w: 2, h: 1 };

/**
 * Gartenplan mit Beeten (US-1.3): Beete per Finger oder Maus aufziehen,
 * verschieben und an der Ecke vergrößern; Raster 0,5 m.
 */
const NO_FEATURES: Feature[] = [];

export function PlanEditor({ gardenW: gw, gardenL: gl, beds, onChange, features = NO_FEATURES, onFeaturesChange, northDeg = 0, onNorthChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Bed[]>(beds);
  const [drawRect, setDrawRect] = useState<Rect | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const drag = useRef<Drag | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const [fdraft, setFdraft] = useState<Feature[]>(features);
  const fdraftRef = useRef(fdraft);
  fdraftRef.current = fdraft;
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Änderungen von außen übernehmen, solange nicht gezogen wird
  useEffect(() => {
    if (!drag.current) setDraft(beds);
  }, [beds]);
  useEffect(() => {
    if (!drag.current) setFdraft(features);
  }, [features]);

  const selectedFeature = fdraft.find((f) => f.id === selectedFeatureId) ?? null;
  const commitFeatures = (next: Feature[]) => {
    setFdraft(next);
    onFeaturesChange?.(next);
  };
  const updateFeature = (id: string, patch: Partial<Feature>) => commitFeatures(fdraft.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const selectBed = (id: string | null) => {
    setSelectedId(id);
    if (id) setSelectedFeatureId(null);
  };
  const selectFeature = (id: string | null) => {
    setSelectedFeatureId(id);
    if (id) setSelectedId(null);
  };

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
      setSelectedFeatureId(null);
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
    selectBed(bed.id);
    drag.current = { kind, id: bed.id, start: toMeters(e), orig: bed.rect };
  };

  const onFeatureDown = (e: PointerEvent, f: Feature, kind: 'fmove' | 'fresize') => {
    if (drawMode) return;
    e.stopPropagation();
    e.preventDefault();
    capture(e);
    selectFeature(f.id);
    drag.current = { kind, id: f.id, start: toMeters(e), orig: f.rect };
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
    const rect = d.kind === 'move' || d.kind === 'fmove' ? moveRect(d.orig, dx, dy, gw, gl) : resizeRect(d.orig, dx, dy, gw, gl);
    if (d.kind === 'fmove' || d.kind === 'fresize') {
      setFdraft((cur) => cur.map((f) => (f.id === d.id ? { ...f, rect } : f)));
      return;
    }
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
      selectBed(bed.id);
      setDrawMode(false);
      return;
    }
    if (d.kind === 'fmove' || d.kind === 'fresize') commitFeatures(fdraftRef.current);
    else commit(draftRef.current);
  };

  const addBed = () => {
    const rect = findFreeSpot(DEFAULT_SIZE, placed.map((b) => b.rect!), gw, gl);
    const bed = newBed(nextBedName(draft), rect);
    commit([...draft, bed]);
    selectBed(bed.id);
  };

  const addFeature = (type: FeatureType, heightM: number, name: string) => {
    const size = FEATURE_TYPES.find((t) => t.value === type)!.size;
    const taken = [...placed.map((b) => b.rect!), ...fdraft.map((f) => f.rect)];
    const f = newFeature(type, heightM, findFreeSpot({ w: Math.min(size.w, gw), h: Math.min(size.h, gl) }, taken, gw, gl), name);
    commitFeatures([...fdraft, f]);
    selectFeature(f.id);
    setAdding(false);
  };

  const onFeatureKey = (e: KeyboardEvent, f: Feature) => {
    const step = GRID;
    const keys: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (keys[e.key]) {
      e.preventDefault();
      const [dx, dy] = keys[e.key];
      updateFeature(f.id, { rect: e.shiftKey ? resizeRect(f.rect, dx, dy, gw, gl) : moveRect(f.rect, dx, dy, gw, gl) });
    }
  };

  const placeExisting = (bed: Bed) => {
    updateBed(bed.id, { rect: findFreeSpot(DEFAULT_SIZE, placed.map((b) => b.rect!), gw, gl) });
    selectBed(bed.id);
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
      selectBed(bed.id);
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
          <span className="muted small">{northText(northDeg)} · Raster {fmtM(GRID)} m</span>
          <div className="actions">
            <button type="button" className={`btn${adding ? ' primary' : ''}`} aria-expanded={adding} onClick={() => setAdding((a) => !a)}>
              Element hinzufügen
            </button>
            <button type="button" className={`btn${drawMode ? ' primary' : ''}`} aria-pressed={drawMode} onClick={() => setDrawMode((m) => !m)}>
              {drawMode ? 'Ziehen zum Zeichnen …' : 'Beet zeichnen'}
            </button>
            <button type="button" className="btn" onClick={addBed}>Beet hinzufügen</button>
          </div>
        </div>
        {adding && <AddFeatureForm onAdd={addFeature} onCancel={() => setAdding(false)} />}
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
          {fdraft.map((f) => (
            <FeatureShape
              key={f.id}
              f={f}
              fs={fs}
              selected={f.id === selectedFeatureId}
              onDown={onFeatureDown}
              onKey={onFeatureKey}
              onFocus={() => selectFeature(f.id)}
            />
          ))}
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
                onFocus={() => selectBed(b.id)}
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
          <NorthArrow deg={northDeg} x={gw - fs * 3} y={fs * 3} size={fs * 1.4} />
          {drawRect && <rect x={drawRect.x} y={drawRect.y} width={drawRect.w} height={drawRect.h} className="draw-rect" pointerEvents="none" />}
        </svg>
        <NorthControl deg={northDeg} onChange={(d) => onNorthChange?.(normDeg(d))} />
        <p className="muted small">
          Beet oder Element antippen und ziehen zum Verschieben, Ecke unten rechts zum Vergrößern. Mit der Tastatur: Pfeiltasten verschieben, Umschalt + Pfeiltasten ändern die Größe.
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
      {selectedFeature && (
        <FeaturePanel
          key={selectedFeature.id}
          f={selectedFeature}
          gw={gw}
          gl={gl}
          northUp={normDeg(northDeg) === 0}
          onChange={(patch) => updateFeature(selectedFeature.id, patch)}
          onDelete={() => {
            commitFeatures(fdraft.filter((f) => f.id !== selectedFeature.id));
            setSelectedFeatureId(null);
          }}
          onClose={() => setSelectedFeatureId(null)}
        />
      )}
      {selected?.rect && (
        <BedPanel
          key={selected.id}
          bed={selected}
          others={draft.filter((b) => b.id !== selected.id)}
          gw={gw}
          gl={gl}
          northUp={normDeg(northDeg) === 0}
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
  northUp: boolean;
  onChange: (patch: Partial<Bed>) => void;
  onDelete: () => void;
  onClose: () => void;
}

function BedPanel({ bed, others, gw, gl, northUp, onChange, onDelete, onClose }: PanelProps) {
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
        {num('x', northUp ? 'Abstand von West in m' : 'Abstand von links in m')}
        {num('y', northUp ? 'Abstand von Nord in m' : 'Abstand von oben in m')}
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

function AddFeatureForm({ onAdd, onCancel }: { onAdd: (type: FeatureType, heightM: number, name: string) => void; onCancel: () => void }) {
  const id = useId();
  const [type, setType] = useState<FeatureType>('gebaeude');
  const [height, setHeight] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const hint = FEATURE_TYPES.find((t) => t.value === type)!.hint;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = heightError(height);
    setError(err);
    if (!err) onAdd(type, Number(height.trim().replace(',', '.')), name);
  };
  return (
    <form className="add-feature" onSubmit={submit} noValidate aria-label="Element hinzufügen">
      <fieldset className="chips">
        <legend>Art</legend>
        {FEATURE_TYPES.map((t) => (
          <label key={t.value} className={`chip${type === t.value ? ' is-on' : ''}`}>
            <input type="radio" name={`${id}-type`} value={t.value} checked={type === t.value} onChange={() => setType(t.value)} />
            {t.label}
          </label>
        ))}
      </fieldset>
      <p className="muted small">{hint}</p>
      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-h`}>Höhe in m (Pflicht)</label>
          <input
            id={`${id}-h`}
            type="text"
            inputMode="decimal"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            placeholder={type === 'baum' ? 'z. B. 8' : 'z. B. 2,5'}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-h-err` : undefined}
          />
          {error && <span id={`${id}-h-err`} className="field-error">{error}</span>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-n`}>Name (freiwillig)</label>
          <input id={`${id}-n`} value={name} onChange={(e) => setName(e.target.value)} placeholder={`z. B. ${type === 'baum' ? 'Walnuss' : type === 'gebaeude' ? 'Wohnhaus' : featureLabel(type)}`} />
        </div>
      </div>
      <div className="actions">
        <button type="submit" className="btn primary">Einzeichnen</button>
        <button type="button" className="btn" onClick={onCancel}>Abbrechen</button>
      </div>
    </form>
  );
}

interface ShapeProps {
  f: Feature;
  fs: number;
  selected: boolean;
  onDown: (e: PointerEvent, f: Feature, kind: 'fmove' | 'fresize') => void;
  onKey: (e: KeyboardEvent, f: Feature) => void;
  onFocus: () => void;
}

function FeatureShape({ f, fs, selected, onDown, onKey, onFocus }: ShapeProps) {
  const r = f.rect;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const h = Math.min(fs * 1.6, r.w / 3, r.h / 3, 1.2);
  const label = `${featureName(f)} · ${fmtM(f.heightM)} m`;
  // schmale, hohe Elemente (z. B. Mauer an der Ostseite) senkrecht beschriften
  const vertical = r.h > r.w * 1.5;
  const long = Math.max(r.w, r.h);
  const short = Math.min(r.w, r.h);
  const font = Math.min(fs, short * 0.8, long / (label.length * 0.62));
  const down = (e: PointerEvent) => onDown(e, f, 'fmove');
  return (
    <g
      className={`feature feature-${f.type}${selected ? ' is-selected' : ''}`}
      tabIndex={0}
      role="button"
      aria-label={`${f.name?.trim() ? `${featureName(f)} (${featureLabel(f.type)})` : featureLabel(f.type)}, ${fmtM(f.heightM)} m hoch`}
      aria-pressed={selected}
      onKeyDown={(e) => onKey(e, f)}
      onFocus={onFocus}
    >
      {f.type === 'baum' ? (
        <>
          <ellipse cx={cx} cy={cy} rx={r.w / 2} ry={r.h / 2} className="feature-shape" onPointerDown={down} />
          <circle cx={cx} cy={cy} r={Math.min(r.w, r.h) / 12} className="feature-trunk" pointerEvents="none" />
        </>
      ) : (
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={f.type === 'hecke' ? Math.min(r.w, r.h) / 2.5 : 0} className="feature-shape" onPointerDown={down} />
      )}
      <text
        x={cx}
        y={f.type === 'baum' ? cy + Math.min(r.h / 4, font * 1.4) : cy}
        fontSize={font}
        className="feature-label"
        pointerEvents="none"
        transform={vertical ? `rotate(-90 ${cx} ${cy})` : undefined}
      >
        {label}
      </text>
      {selected && (
        <rect x={r.x + r.w - h / 2} y={r.y + r.h - h / 2} width={h} height={h} className="bed-handle" aria-hidden="true" onPointerDown={(e) => onDown(e, f, 'fresize')} />
      )}
    </g>
  );
}

/** Nordpfeil im Plan, gedreht um deg Grad im Uhrzeigersinn. */
function NorthArrow({ deg, x, y, size }: { deg: number; x: number; y: number; size: number }) {
  return (
    <g className="north-arrow" transform={`translate(${x} ${y}) rotate(${deg})`} pointerEvents="none" aria-hidden="true">
      <circle r={size} className="north-ring" />
      <path d={`M0 ${-size * 0.85} L${size * 0.38} ${size * 0.5} L0 ${size * 0.25} L${-size * 0.38} ${size * 0.5} Z`} className="north-needle" />
      <text y={-size * 1.4} fontSize={size * 0.75} className="north-n">N</text>
    </g>
  );
}

function NorthControl({ deg, onChange }: { deg: number; onChange: (deg: number) => void }) {
  return (
    <div className="north-control" role="group" aria-label="Nordpfeil">
      <svg width="28" height="28" viewBox="-14 -14 28 28" aria-hidden="true">
        <g transform={`rotate(${deg})`}>
          <path d="M0 -11 L5 6 L0 3 L-5 6 Z" fill="currentColor" />
        </g>
      </svg>
      <span className="small" aria-live="polite">{northText(deg)}</span>
      <button type="button" className="btn small-btn" aria-label="Nordpfeil 15 Grad gegen den Uhrzeigersinn drehen" onClick={() => onChange(deg - 15)}>↺ 15°</button>
      <button type="button" className="btn small-btn" aria-label="Nordpfeil 15 Grad im Uhrzeigersinn drehen" onClick={() => onChange(deg + 15)}>↻ 15°</button>
      {normDeg(deg) !== 0 && (
        <button type="button" className="btn small-btn" onClick={() => onChange(0)}>Norden oben</button>
      )}
    </div>
  );
}

interface FeaturePanelProps {
  f: Feature;
  gw: number;
  gl: number;
  northUp: boolean;
  onChange: (patch: Partial<Feature>) => void;
  onDelete: () => void;
  onClose: () => void;
}

function FeaturePanel({ f, gw, gl, northUp, onChange, onDelete, onClose }: FeaturePanelProps) {
  const id = useId();
  const r = f.rect;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [heightText, setHeightText] = useState(fmtM(f.heightM));
  const [heightErr, setHeightErr] = useState<string | null>(null);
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
    <aside className="card bed-panel" aria-label={`Element ${featureName(f)}`}>
      <div className="page-head">
        <h2>{featureName(f)}</h2>
        <button type="button" className="term-close" aria-label="Auswahl schließen" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <div className="field">
        <label className="field-label" htmlFor={`${id}-type`}>Art</label>
        <select id={`${id}-type`} value={f.type} onChange={(e) => onChange({ type: e.target.value as FeatureType })}>
          {FEATURE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label className="field-label" htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          value={f.name ?? ''}
          placeholder={featureLabel(f.type)}
          onChange={(e) => onChange({ name: e.target.value || undefined })}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor={`${id}-height`}>Höhe in m (Pflicht)</label>
        <input
          id={`${id}-height`}
          type="text"
          inputMode="decimal"
          value={heightText}
          onChange={(e) => {
            setHeightText(e.target.value);
            const err = heightError(e.target.value);
            setHeightErr(err);
            if (!err) onChange({ heightM: Number(e.target.value.trim().replace(',', '.')) });
          }}
          onBlur={() => {
            // ungültige Eingabe verwerfen, die letzte gültige Höhe bleibt
            if (heightErr) {
              setHeightText(fmtM(f.heightM));
              setHeightErr(null);
            }
          }}
          aria-invalid={heightErr ? true : undefined}
          aria-describedby={heightErr ? `${id}-height-err` : undefined}
        />
        {heightErr && <span id={`${id}-height-err`} className="field-error">{heightErr}</span>}
      </div>
      <div className="field-row">
        {num('w', f.type === 'baum' ? 'Kronenbreite in m' : 'Breite in m')}
        {num('h', f.type === 'baum' ? 'Kronentiefe in m' : 'Länge in m')}
      </div>
      <div className="field-row">
        {num('x', northUp ? 'Abstand von West in m' : 'Abstand von links in m')}
        {num('y', northUp ? 'Abstand von Nord in m' : 'Abstand von oben in m')}
      </div>
      {confirmDelete ? (
        <div className="confirm" role="alertdialog" aria-label="Element löschen?">
          <p>„{featureName(f)}“ wirklich löschen?</p>
          <div className="actions">
            <button type="button" className="btn danger" onClick={onDelete}>Ja, löschen</button>
            <button type="button" className="btn" onClick={() => setConfirmDelete(false)}>Abbrechen</button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn" onClick={() => setConfirmDelete(true)}>Element löschen</button>
      )}
    </aside>
  );
}
