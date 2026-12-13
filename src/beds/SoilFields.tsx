import { useId } from 'react';
import { Term } from '../glossary/Term';
import { PH_OPTIONS, SOIL_FIELDS, phLabel, type SoilField, type SoilInfo } from './soil';

interface Props {
  value: SoilInfo;
  onChange: (next: SoilInfo) => void;
  /** Gartenwerte; wenn gesetzt, gilt eine leere Auswahl als „wie Garten“ */
  inherit?: SoilInfo;
}

/** Drei Auswahlfelder für Bodenart, Feuchte und Humus (US-5.1). */
export function SoilFields({ value, onChange, inherit }: Props) {
  const id = useId();
  const set = (field: SoilField, v: string) => {
    const next = { ...value } as Record<string, string | undefined>;
    if (v) next[field] = v;
    else delete next[field];
    onChange(next as SoilInfo);
  };

  return (
    <div className="soil-fields">
      {SOIL_FIELDS.map((f) => {
        const own = value[f.field];
        const inherited = inherit?.[f.field];
        const shown = own ?? inherited;
        const hint = f.options.find((o) => o.value === shown)?.hint;
        const selId = `${id}-${f.field}`;
        const helpId = `${selId}-help`;
        return (
          <div className="field" key={f.field}>
            <span className="field-label-row">
              <label className="field-label" htmlFor={selId}>{f.label}</label>
              <Term id={f.glossary}>Was heißt das?</Term>
            </span>
            <select id={selId} value={own ?? ''} onChange={(e) => set(f.field, e.target.value)} aria-describedby={helpId}>
              <option value="">{inherit ? `wie Garten (${inherited ?? 'unbekannt'})` : 'unbekannt'}</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <span id={helpId} className="field-help">
              {hint ? hint : f.field === 'type' ? <>Unsicher? Mach die <Term id="fingerprobe" />.</> : 'Noch nicht angegeben.'}
            </span>
          </div>
        );
      })}
      <PhField value={value.ph} inherited={inherit?.ph} inherit={!!inherit} onChange={(ph) => {
        const next = { ...value };
        if (ph === undefined) delete next.ph;
        else next.ph = ph;
        onChange(next);
      }} />
    </div>
  );
}

function PhField({ value, inherited, inherit, onChange }: { value?: number; inherited?: number; inherit: boolean; onChange: (ph?: number) => void }) {
  const id = useId();
  return (
    <div className="field">
      <span className="field-label-row">
        <label className="field-label" htmlFor={id}>pH-Wert</label>
        <Term id="ph-wert">Was heißt das?</Term>
      </span>
      <select id={id} value={value === undefined ? '' : String(value)} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)} aria-describedby={`${id}-help`}>
        <option value="">{inherit ? `wie Garten (${inherited === undefined ? 'unbekannt' : phLabel(inherited)})` : 'unbekannt'}</option>
        {PH_OPTIONS.map((ph) => (
          <option key={ph} value={String(ph)}>{phLabel(ph)}</option>
        ))}
      </select>
      <span id={`${id}-help`} className="field-help">Aus einem Bodentest, z. B. Teststreifen aus dem Gartenhandel.</span>
    </div>
  );
}
