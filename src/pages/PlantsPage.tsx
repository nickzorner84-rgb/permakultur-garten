import { useId, useMemo, useState } from 'react';
import { PLANTS } from '../plants/data';
import { EMPTY_FILTER, filterPlants, isFiltered, type PlantFilter } from '../plants/filter';
import { CATEGORY_LABEL, type Category, type Feeder, type Light, type SoilType } from '../plants/types';
import { Term } from '../glossary/Term';

const LIGHT_LABEL: Record<Light, string> = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' };
const SOIL_LABEL: Record<SoilType, string> = { sandig: 'sandig', lehmig: 'lehmig', tonig: 'tonig' };
const FEEDER_LABEL: Record<Feeder, string> = { starkzehrer: 'Starkzehrer', mittelzehrer: 'Mittelzehrer', schwachzehrer: 'Schwachzehrer' };

const usedCategories = [...new Set(PLANTS.map((p) => p.category))] as Category[];

export function PlantsPage() {
  const [filter, setFilter] = useState<PlantFilter>(EMPTY_FILTER);
  const searchId = useId();
  const results = useMemo(() => filterPlants(PLANTS, filter), [filter]);

  function toggle<K extends 'categories' | 'light' | 'soil'>(key: K, value: PlantFilter[K][number]) {
    setFilter((f) => {
      const list = f[key] as string[];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      return { ...f, [key]: next };
    });
  }

  const group = <T extends string>(key: 'categories' | 'light' | 'soil', legend: string, values: T[], label: (v: T) => string) => (
    <fieldset className="chips">
      <legend>{legend}</legend>
      {values.map((v) => {
        const on = (filter[key] as string[]).includes(v);
        return (
          <label key={v} className={`chip${on ? ' is-on' : ''}`}>
            <input type="checkbox" checked={on} onChange={() => toggle(key, v as never)} />
            {label(v)}
          </label>
        );
      })}
    </fieldset>
  );

  return (
    <section className="stack">
      <div>
        <h1>Pflanzenlexikon</h1>
        <p className="muted">
          {PLANTS.length} Gemüse und Kräuter für Süddeutschland, jeweils mit Quelle. Werte ohne Quellenbeleg sind als Erfahrungswert
          gekennzeichnet.
        </p>
      </div>

      <div className="card filters">
        <div className="field">
          <label className="field-label" htmlFor={searchId}>Suchen</label>
          <input
            id={searchId}
            type="search"
            placeholder="deutscher oder botanischer Name, z. B. Möhre oder Daucus"
            value={filter.query}
            onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))}
          />
        </div>
        {group('categories', 'Kategorie', usedCategories, (c) => CATEGORY_LABEL[c])}
        {group('light', 'Licht', ['sonne', 'halbschatten', 'schatten'] as Light[], (l) => LIGHT_LABEL[l])}
        {group('soil', 'Boden', ['sandig', 'lehmig', 'tonig'] as SoilType[], (s) => SOIL_LABEL[s])}
        <div className="filter-foot">
          <span role="status" aria-live="polite">
            {results.length} von {PLANTS.length} Pflanzen
          </span>
          <button type="button" className="btn small-btn" disabled={!isFiltered(filter)} onClick={() => setFilter(EMPTY_FILTER)}>
            Filter zurücksetzen
          </button>
        </div>
      </div>

      {results.length === 0 ? (
        <p className="muted">Keine Pflanze passt zu Suche und Filtern. Setze einzelne Filter zurück.</p>
      ) : (
        <ul className="plant-list">
          {results.map((p) => (
            <li key={p.id} className="card plant-card">
              <div>
                <h2>{p.nameDe}</h2>
                <p className="botanical">{p.nameBotanical}</p>
              </div>
              <dl className="plant-facts">
                <div><dt>Kategorie</dt><dd>{CATEGORY_LABEL[p.category]}</dd></div>
                <div><dt>Licht</dt><dd>{p.light.map((l) => LIGHT_LABEL[l]).join(', ')}</dd></div>
                <div><dt>Boden</dt><dd>{p.soil.types.join(', ')}</dd></div>
                <div><dt>Nährstoffe</dt><dd><Term id={p.feeder}>{FEEDER_LABEL[p.feeder]}</Term></dd></div>
                <div><dt>Abstand</dt><dd>{p.spacingCm.betweenRows ? `${p.spacingCm.betweenRows} × ${p.spacingCm.inRow}` : p.spacingCm.inRow} cm</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
