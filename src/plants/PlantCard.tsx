import type { ReactNode } from 'react';
import { Term } from '../glossary/Term';
import { CATEGORY_LABEL, type Plant, type SourcedField } from './types';
import { FEEDER_LABEL, FIELD_LABEL, LEVEL_LABEL, LIGHT_LABEL, hardinessText, phText } from './labels';
import { isProof, unsourcedFields } from './validate';

/** Steckbrief einer Pflanze mit Standortwerten und Belegen (US-2.8). */
export function PlantCard({ plant: p, children }: { plant: Plant; children?: ReactNode }) {
  const open = new Set(unsourcedFields(p));
  const fact = (label: string, field: SourcedField | null, value: ReactNode) => (
    <div>
      <dt>{label}</dt>
      <dd>
        {value}
        {field && open.has(field) && (
          <span className="exp-badge" title="Kein Quellenbeleg, allgemeines Gartenwissen">
            {' '}
            <Term id="erfahrungswert">Erfahrungswert</Term>
          </span>
        )}
      </dd>
    </div>
  );
  const proofs = p.sources.filter(isProof);
  const checks = p.sources.filter((s) => !isProof(s));
  return (
    <article className="card plant-card" aria-label={p.nameDe}>
      <div>
        <h2>{p.nameDe}</h2>
        <p className="botanical">{p.nameBotanical}</p>
      </div>
      <dl className="plant-facts">
        {fact('Kategorie', null, CATEGORY_LABEL[p.category])}
        {fact('Licht', 'light', p.light.map((l) => LIGHT_LABEL[l]).join(', '))}
        {fact('Boden', 'soil', p.soil.types.join(', '))}
        {fact('pH-Wert', 'ph', phText(p))}
        {fact('Wasser', 'water', LEVEL_LABEL[p.water])}
        {fact('Winterhärte', 'hardinessC', hardinessText(p.hardinessC))}
        {fact('Nährstoffe', 'feeder', <Term id={p.feeder}>{FEEDER_LABEL[p.feeder]}</Term>)}
        {fact('Abstand', 'spacingCm', `${p.spacingCm.betweenRows ? `${p.spacingCm.betweenRows} × ${p.spacingCm.inRow}` : p.spacingCm.inRow} cm`)}
      </dl>
      {children}
      <details className="sources">
        <summary>Quellen ({proofs.length})</summary>
        <ul>
          {proofs.map((s, i) => (
            <li key={i}>
              {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}
              {s.publisher && <span className="muted">, {s.publisher}</span>}
              {s.fields && <div className="muted small">Belegt: {s.fields.map((f) => FIELD_LABEL[f]).join(', ')}</div>}
            </li>
          ))}
        </ul>
        {checks.length > 0 && (
          <>
            <p className="small"><strong>Gegenprüfung</strong></p>
            <ul>
              {checks.map((s, i) => (
                <li key={i}>
                  {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}
                  {s.fields && <div className="muted small">Verglichen: {s.fields.map((f) => FIELD_LABEL[f]).join(', ')}</div>}
                  {s.deviations?.length ? (
                    <ul className="deviations">
                      {s.deviations.map((d, j) => <li key={j}>{d}</li>)}
                    </ul>
                  ) : (
                    <div className="small">Keine Abweichung.</div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        {open.size > 0 && <p className="muted small">Ohne Beleg (Erfahrungswert): {[...open].map((f) => FIELD_LABEL[f]).join(', ')}.</p>}
      </details>
    </article>
  );
}
