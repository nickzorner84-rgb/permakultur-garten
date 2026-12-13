import { useState } from 'react';
import { PlanEditor } from '../plan/PlanEditor';
import { GardenForm } from '../garden/GardenForm';
import { plzRegion } from '../garden/model';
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
      <PlanEditor
        gardenW={active.widthM}
        gardenL={active.lengthM}
        beds={active.beds ?? []}
        onChange={(beds) => saveGarden({ ...active, beds })}
        features={active.features ?? []}
        onFeaturesChange={(features) => saveGarden({ ...active, features })}
        northDeg={active.northDeg ?? 0}
        onNorthChange={(northDeg) => saveGarden({ ...active, northDeg })}
      />
    </section>
  );
}
