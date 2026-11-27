import { useCallback, useState } from 'react';

const STORAGE_KEY = 'atkjink_hub_pins';

export function usePinnedLinks() {
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const persist = (next: string[]) => {
    setPinnedIds(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const togglePin = useCallback(
    (id: string): boolean => {
      const exists = pinnedIds.includes(id);
      const next = exists ? pinnedIds.filter((item) => item !== id) : [...pinnedIds, id];
      persist(next);
      return !exists;
    },
    [pinnedIds]
  );

  const clearPins = useCallback(() => {
    persist([]);
  }, []);

  return { pinnedIds, togglePin, clearPins };
}
