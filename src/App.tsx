import type { ReactElement } from 'react';
import { ROUTES, useRoute, type RouteId } from './routes';
import { PlanPage } from './pages/PlanPage';
import { StandortPage } from './pages/StandortPage';
import { PlantsPage } from './pages/PlantsPage';
import { GlossaryPage } from './pages/GlossaryPage';
import { BedPlantsPage } from './pages/BedPlantsPage';

const PAGES: Record<RouteId, () => ReactElement> = {
  plan: PlanPage,
  pflanzen: PlantsPage,
  standort: StandortPage,
  glossar: GlossaryPage,
  beet: BedPlantsPage,
};

export function App() {
  const route = useRoute();
  const Page = PAGES[route];
  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/plan">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" />
            <path d="M5 19l7-7" />
          </svg>
          <span>Gartenplaner</span>
        </a>
        <nav aria-label="Hauptnavigation" className="mainnav">
          {ROUTES.map((r) => (
            <a key={r.id} href={`#/${r.id}`} aria-current={route === r.id || (route === 'beet' && r.id === 'standort') ? 'page' : undefined}>
              {r.label}
            </a>
          ))}
        </nav>
      </header>
      <main className="content">
        <Page />
      </main>
    </div>
  );
}
