import { useId, useState, type FormEvent } from 'react';
import { LIGHT_OPTIONS, lightLabel, newBed, type Bed, type LightValue } from '../beds/model';
import { useGardens } from '../garden/useGardens';
import { Term } from '../glossary/Term';
import { SoilFields } from '../beds/SoilFields';
import { effectiveSoil, soilSummary, stripEmpty, type SoilInfo } from '../beds/soil';

export function StandortPage() {
  const { active, saveGarden } = useGardens();

  if (!active) {
    return (
      <section className="card">
        <h1>Standort</h1>
        <p className="muted">Lege zuerst einen Garten an, dann kannst du für jedes Beet Licht und Boden festhalten.</p>
        <a className="btn primary link-btn" href="#/plan">Garten anlegen</a>
      </section>
    );
  }

  const beds = active.beds ?? [];
  const setBeds = (next: Bed[]) => saveGarden({ ...active, beds: next });
  const setLight = (id: string, light: LightValue) => setBeds(beds.map((b) => (b.id === id ? { ...b, light } : b)));
  const setBedSoil = (id: string, soil: SoilInfo) =>
    setBeds(beds.map((b) => (b.id === id ? { ...b, soil: stripEmpty(soil) } : b)));
  const gardenSoil = active.soil ?? {};

  return (
    <section className="stack">
      <div>
        <h1>Standort</h1>
        <p className="muted">{active.name} · Licht und Boden je Beet festhalten. Die Pflanzenvorschläge richten sich danach.</p>
      </div>

      <div className="card light-legend" aria-label="Was bedeuten die Lichtwerte?">
        <h2>Was bedeuten die Lichtwerte?</h2>
        <ul>
          {LIGHT_OPTIONS.map((o) => (
            <li key={o.value}>
              <span className={`light-dot light-${o.value}`} aria-hidden="true" />
              <span><strong><Term id={o.value}>{o.label}</Term>:</strong> {o.hours}. <span className="muted">{o.hint}.</span></span>
            </li>
          ))}
        </ul>
        <p className="muted small">Zähle die Stunden an einem sonnigen Tag zwischen April und September. Später schätzt die App das aus dem Schattenwurf.</p>
      </div>

      <div className="card">
        <h2>Boden im ganzen Garten</h2>
        <p className="muted small">Gilt als Vorgabe für alle Beete. Weicht ein Beet ab, änderst du es unten beim Beet.</p>
        <SoilFields value={gardenSoil} onChange={(soil) => saveGarden({ ...active, soil: stripEmpty(soil) })} />
      </div>

      {beds.length === 0 ? (
        <p className="muted">Noch keine Beete. Lege unten dein erstes Beet an.</p>
      ) : (
        <ul className="bed-list">
          {beds.map((b) => (
            <li key={b.id} className="card">
              <BedLight bed={b} onChange={(l) => setLight(b.id, l)} />
              <BedSoil bed={b} gardenSoil={gardenSoil} onChange={(soil) => setBedSoil(b.id, soil)} />
              <div className="bed-actions">
                <a className="btn primary link-btn" href={`#/beet/${encodeURIComponent(b.id)}`}>Passende Pflanzen für {b.name}</a>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AddBed existing={beds} onAdd={(name) => setBeds([...beds, newBed(name)])} />
    </section>
  );
}

function BedLight({ bed, onChange }: { bed: Bed; onChange: (l: LightValue) => void }) {
  const name = useId();
  return (
    <fieldset className="bed-light">
      <legend>
        <span className="bed-name">{bed.name}</span>
        <span className="muted"> · {lightLabel(bed.light)}</span>
      </legend>
      <div className="seg">
        {LIGHT_OPTIONS.map((o) => (
          <label key={o.value} className={`seg-item${bed.light === o.value ? ' is-on' : ''}`}>
            <input type="radio" name={name} value={o.value} checked={bed.light === o.value} onChange={() => onChange(o.value)} />
            <span className={`light-dot light-${o.value}`} aria-hidden="true" />
            <span>
              <span className="seg-label">{o.label}</span>
              <span className="seg-sub">{o.hours}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function BedSoil({ bed, gardenSoil, onChange }: { bed: Bed; gardenSoil: SoilInfo; onChange: (s: SoilInfo) => void }) {
  const own = stripEmpty(bed.soil);
  const differs = Object.keys(own).length > 0;
  return (
    <div className="bed-soil">
      <h3>
        Boden <span className="muted">· {soilSummary(effectiveSoil(gardenSoil, own))}{differs ? '' : ' (wie Garten)'}</span>
      </h3>
      <SoilFields value={own} inherit={gardenSoil} onChange={onChange} />
      {differs && (
        <button type="button" className="btn small-btn" onClick={() => onChange({})}>Auf Gartenwerte zurücksetzen</button>
      )}
    </div>
  );
}

function AddBed({ existing, onAdd }: { existing: Bed[]; onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const errId = useId();
  const inputId = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setError('Bitte gib dem Beet einen Namen.');
    if (existing.some((b) => b.name.toLowerCase() === n.toLowerCase())) return setError('Ein Beet mit diesem Namen gibt es schon.');
    onAdd(n);
    setName('');
    setError(null);
  };
  return (
    <form className="card add-bed" onSubmit={submit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor={inputId}>Neues Beet</label>
        <input id={inputId} value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Gemüsebeet Süd" aria-invalid={error ? true : undefined} aria-describedby={error ? errId : undefined} />
        {error && <span id={errId} className="field-error">{error}</span>}
      </div>
      <button type="submit" className="btn primary">Beet hinzufügen</button>
    </form>
  );
}
