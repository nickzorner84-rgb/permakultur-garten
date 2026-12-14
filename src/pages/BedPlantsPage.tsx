import { useMemo } from 'react';
import { lightLabel, type Bed } from '../beds/model';
import { addPlanting, layoutPlantings, removePlanting } from '../beds/planting';
import { fmtM } from '../beds/geometry';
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
  const { active, saveGarden } = useGardens();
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
  const planted = new Set((bed.plantings ?? []).map((p) => p.plantId));
  const updateBed = (next: Bed) => saveGarden({ ...active, beds: (active.beds ?? []).map((b) => (b.id === next.id ? next : b)) });
  const add = (plantId: string) => updateBed(addPlanting(bed, plantId));
  const remove = (plantId: string) => updateBed(removePlanting(bed, plantId));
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
      <InBed bed={bed} onRemove={remove} />
      {GROUPS.map(({ fit, title }) => {
        const list = recs.filter((r) => r.fit === fit);
        if (list.length === 0) return null;
        const body = (
          <ul className="rec-list" aria-label={title}>
            {list.map((r) => <RecItem key={r.plant.id} rec={r} planted={planted.has(r.plant.id)} onAdd={() => add(r.plant.id)} />)}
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

function InBed({ bed, onRemove }: { bed: Bed; onRemove: (plantId: string) => void }) {
  const ids = (bed.plantings ?? []).map((p) => p.plantId);
  const layout = layoutPlantings(bed, PLANTS);
  return (
    <div className="card in-bed" aria-label="Im Beet">
      <h2>Im Beet</h2>
      {ids.length === 0 ? (
        <p className="muted">Noch leer. Tippe unten bei einer Pflanze auf „Ins Beet setzen“.</p>
      ) : (
        <>
          {bed.rect ? (
            <p className="muted small">
              {fmtM(bed.rect.w)} × {fmtM(bed.rect.h)} m. Jede Pflanzenart bekommt einen gleich breiten Streifen; die Anzahl ergibt sich aus dem <Term id="pflanzabstand">Pflanzabstand</Term>.
            </p>
          ) : (
            <p className="notice small" role="note">
              Zeichne das Beet im <a href="#/plan">Gartenplan</a> ein, dann rechnet die App Abstand und Anzahl aus.
            </p>
          )}
          <ul className="planting-list">
            {ids.map((id) => {
              const p = PLANTS.find((x) => x.id === id);
              const l = layout?.find((x) => x.plant.id === id);
              if (!p) return null;
              return (
                <li key={id}>
                  <div>
                    <strong>{p.nameDe}</strong>
                    {l && (
                      <span className="planting-calc">
                        {l.count > 0
                          ? `${l.count} Pflanzen: ${l.rows} ${l.rows === 1 ? 'Reihe' : 'Reihen'} à ${l.perRow}, Abstand ${l.rowCm} × ${l.inRowCm} cm, Fläche ${fmtM(l.areaW)} × ${fmtM(l.areaH)} m`
                          : `Zu wenig Platz: eine Pflanze braucht ${l.rowCm} × ${l.inRowCm} cm, der Streifen ist ${fmtM(l.areaW)} × ${fmtM(l.areaH)} m`}
                      </span>
                    )}
                  </div>
                  <button type="button" className="btn small-btn" aria-label={`${p.nameDe} aus dem Beet nehmen`} onClick={() => onRemove(id)}>
                    Entfernen
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function RecItem({ rec, planted, onAdd }: { rec: Recommendation; planted: boolean; onAdd: () => void }) {
  const p = rec.plant;
  return (
    <li className={`card rec rec-${rec.fit}`}>
      <div className="rec-head">
        <h3>{p.nameDe}</h3>
        <span className="muted small">{CATEGORY_LABEL[p.category]}</span>
      </div>
      <p className="rec-reason">{rec.reason}</p>
      <button type="button" className={`btn small-btn${planted ? '' : ' primary'}`} disabled={planted} aria-label={planted ? `${p.nameDe} ist im Beet` : `${p.nameDe} ins Beet setzen`} onClick={onAdd}>
        {planted ? 'Im Beet' : 'Ins Beet setzen'}
      </button>
    </li>
  );
}
