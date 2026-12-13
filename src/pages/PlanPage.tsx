import { useState, type ReactElement } from 'react';
import { GardenForm } from '../garden/GardenForm';
import { plzRegion, type Garden } from '../garden/model';
import { useGardens } from '../garden/useGardens';

const REGION_LABEL = { BY: 'Bayern', BW: 'Baden-Württemberg', 'BY/BW': 'Bayern/Baden-Württemberg', other: 'außerhalb von BY/BW' } as const;

function fmt(n: number) {
  return n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

export function PlanPage() {
  const { active, saveGarden } = useGardens();
  const [editing, setEditing] = useState(false);

  if (!active || editing) {
    return (
      <GardenForm
        garden={active ?? undefined}
        onSave={(g) => {
          saveGarden(g);
          setEditing(false);
        }}
        onCancel={active ? () => setEditing(false) : undefined}
      />
    );
  }

  return (
    <section className="stack">
      <div className="page-head">
        <div>
          <h1>{active.name}</h1>
          <p className="muted">
            {fmt(active.widthM)} × {fmt(active.lengthM)} m · {fmt(active.widthM * active.lengthM)} m²
            {active.plz && ` · PLZ ${active.plz} (${REGION_LABEL[plzRegion(active.plz)]})`}
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setEditing(true)}>Bearbeiten</button>
      </div>
      <GardenOutline garden={active} />
    </section>
  );
}

/** Maßstäbliche Umrissvorschau mit 1-m-Raster; Beete folgen in US-1.3. */
function GardenOutline({ garden }: { garden: Garden }) {
  const { widthM: w, lengthM: l } = garden;
  const step = Math.max(w, l) > 60 ? 10 : 1;
  const lines: ReactElement[] = [];
  for (let x = step; x < w; x += step) lines.push(<line key={`x${x}`} x1={x} y1={0} x2={x} y2={l} />);
  for (let y = step; y < l; y += step) lines.push(<line key={`y${y}`} x1={0} y1={y} x2={w} y2={y} />);
  return (
    <div className="card">
      <p className="muted small">Norden oben · Raster {step} m</p>
      <svg className="outline" viewBox={`0 0 ${w} ${l}`} role="img" aria-label={`Gartenumriss ${fmt(w)} mal ${fmt(l)} Meter`} preserveAspectRatio="xMidYMid meet">
        <rect x={0} y={0} width={w} height={l} className="outline-area" />
        <g className="outline-grid">{lines}</g>
      </svg>
    </div>
  );
}
