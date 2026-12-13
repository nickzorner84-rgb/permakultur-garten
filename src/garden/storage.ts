import type { Garden } from './model';

/**
 * Speicherung auf dem Gerät. Für das MVP reicht localStorage (synchron,
 * überall verfügbar, offline). Die Schnittstelle ist so geschnitten, dass
 * später IndexedDB dahinter stehen kann.
 */
const KEY = 'gartenplaner.v1.state';

export interface StoredState {
  gardens: Garden[];
  activeId: string | null;
}

const EMPTY: StoredState = { gardens: [], activeId: null };

export function loadState(storage: Storage = window.localStorage): StoredState {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as StoredState;
    if (!Array.isArray(parsed.gardens)) return EMPTY;
    return { gardens: parsed.gardens, activeId: parsed.activeId ?? parsed.gardens[0]?.id ?? null };
  } catch {
    return EMPTY;
  }
}

export function saveState(state: StoredState, storage: Storage = window.localStorage): void {
  storage.setItem(KEY, JSON.stringify(state));
}
