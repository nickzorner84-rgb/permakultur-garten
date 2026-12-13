import { useMemo } from 'react';
import { lightLabel } from '../beds/model';
import { effectiveSoil, soilSummary } from '../beds/soil';
import { useGardens } from '../garden/useGardens';
import { Term } from '../glossary/Term';
import { PLANTS } from '../plants/data';
import { CATEGORY_LABEL } from '../plants/types';
import { recommend, WINTER_MIN_C, type Fit, type Recommendation } from '../recommend/recommend';
import { useRouteParam } from '../routes';

const GROUPS: { fit: Fit; title: string }[] = [
  { fit: 'gut', title: 'Passt gut' },
  { fit: 'bedingt', title: 'Passt bedingt' },
  { fit: 'nicht', title: 'Passt nicht' },
];

/** Passende Pflanzen je Beet (US-6.1), erreichbar über #/beet/<id>. */
export function BedPlantsPage() {
  const { active } = useGardens();
  const bedId = useRouteParam();
  const bed = active?.beds?.find((b) => b.id === bedId);
  const soil = useMemo(() => effectiveSoil(active?.soil, bed?.soil), [active?.soil, bed?.soil]);
  const recs = useMemo(() => (bed ? recommend(PLANTS, { light: bed.light, soil }) : []), [bed, soil]);

  if (!active || !bed) {
    return (
      <section className="card">
        <h1>Beet nicht gefunden</h1>
        <p className="muted">Wähle ein Beet auf der Standort-Seite.</p>
        <a className="btn primary link-btn" href="#/standort">Zum Standort</a>
      </section>
    );
  }

  const unknown = recs[0]?.unknown ?? [];
  return (
    <section className="stack">
      <div>
        <p className="muted small"><a href="#/standort">Standort</a> › {bed.name}</p>
        <h1>Pflanzen für {bed.name}</h1>
        <p className="muted">
          Licht: {lightLabel(bed.light)} · Boden: {soilSummary(soil)} · Winter bis {String(WINTER_MIN_C).replace('-', '−')} °C (<Term id="winterhaerte">Winterhärte</Term>)
        </p>
      </div>
      {unknown.length > 0 && (
        <p className="card notice" role="note">
          Noch nicht erfasst: {unknown.join(', ')}. Diese Punkte fließen erst ein, wenn du sie auf der <a href="#/standort">Standort-Seite</a> angibst.
        </p>
      )}
      {GROUPS.map(({ fit, title }) => {
        const list = recs.filter((r) => r.fit === fit);
        if (list.length === 0) return null;
        const body = (
          <ul className="rec-list" aria-label={title}>
            {list.map((r) => <RecItem key={r.plant.id} rec={r} />)}
          </ul>
        );
        return fit === 'nicht' ? (
          <details key={fit} className="rec-group">
            <summary><h2>{title} ({list.length})</h2></summary>
            {body}
          </details>
        ) : (
          <div key={fit} className="rec-group">
            <h2>{title} ({list.length})</h2>
            {body}
          </div>
        );
      })}
    </section>
  );
}

function RecItem({ rec }: { rec: Recommendation }) {
  const p = rec.plant;
  return (
    <li className={`card rec rec-${rec.fit}`}>
      <div className="rec-head">
        <h3>{p.nameDe}</h3>
        <span className="muted small">{CATEGORY_LABEL[p.category]}</span>
      </div>
      <p className="rec-reason">{rec.reason}</p>
    </li>
  );
}
