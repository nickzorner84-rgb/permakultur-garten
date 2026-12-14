import { useEffect, useState } from 'react';

export type RouteId = 'plan' | 'pflanzen' | 'standort' | 'glossar' | 'beet';

export const ROUTES: { id: RouteId; label: string }[] = [
  { id: 'plan', label: 'Gartenplan' },
  { id: 'pflanzen', label: 'Pflanzenlexikon' },
  { id: 'standort', label: 'Standort' },
  { id: 'glossar', label: 'Glossar' },
];

/** Seiten ohne Eintrag in der Navigation, z. B. #/beet/<id> */
const HIDDEN: RouteId[] = ['beet'];

function safeDecode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    // kaputte Prozent-Kodierung (z. B. "#/glossar/%E0") darf die App nicht abstürzen lassen
    return part;
  }
}

function segments(hash: string): string[] {
  return hash.replace(/^#\/?/, '').split('/').map(safeDecode);
}

export function parseHash(hash: string): RouteId {
  const id = segments(hash)[0];
  return ROUTES.some((r) => r.id === id) || HIDDEN.includes(id as RouteId) ? (id as RouteId) : 'plan';
}

/** Zweiter Teil des Hash, z. B. "mulch" bei #/glossar/mulch */
export function parseParam(hash: string): string | null {
  return segments(hash)[1] || null;
}

function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

/** Hash-Routing: funktioniert auf GitHub Pages und offline ohne Server-Konfiguration. */
export function useRoute(): RouteId {
  return parseHash(useHash());
}

export function useRouteParam(): string | null {
  return parseParam(useHash());
}
