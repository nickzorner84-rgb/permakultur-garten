import { useEffect, useState } from 'react';

export type RouteId = 'plan' | 'pflanzen' | 'standort' | 'glossar';

export const ROUTES: { id: RouteId; label: string }[] = [
  { id: 'plan', label: 'Gartenplan' },
  { id: 'pflanzen', label: 'Pflanzenlexikon' },
  { id: 'standort', label: 'Standort' },
  { id: 'glossar', label: 'Glossar' },
];

export function parseHash(hash: string): RouteId {
  const id = hash.replace(/^#\/?/, '').split('/')[0];
  return ROUTES.some((r) => r.id === id) ? (id as RouteId) : 'plan';
}

/** Hash-Routing: funktioniert auf GitHub Pages und offline ohne Server-Konfiguration. */
export function useRoute(): RouteId {
  const [route, setRoute] = useState<RouteId>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
