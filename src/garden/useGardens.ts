import { useCallback, useState } from 'react';
import type { Garden } from './model';
import { loadState, saveState, type StoredState } from './storage';

export function useGardens() {
  const [state, setState] = useState<StoredState>(() => loadState());

  const update = useCallback((fn: (s: StoredState) => StoredState) => {
    setState((prev) => {
      const next = fn(prev);
      saveState(next);
      return next;
    });
  }, []);

  const saveGarden = useCallback(
    (g: Garden) =>
      update((s) => {
        const exists = s.gardens.some((x) => x.id === g.id);
        return {
          gardens: exists ? s.gardens.map((x) => (x.id === g.id ? g : x)) : [...s.gardens, g],
          activeId: g.id,
        };
      }),
    [update],
  );

  const active = state.gardens.find((g) => g.id === state.activeId) ?? null;
  return { gardens: state.gardens, active, saveGarden };
}
