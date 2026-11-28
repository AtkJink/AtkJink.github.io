import { useCallback, useEffect, useRef, useState } from 'react';
import { MicroGridHub } from './components/MicroGridHub';
import {
  RippleTransitionOverlay,
  type RippleTransitionState,
} from './components/RippleTransitionOverlay';
import type { WorkshopCategoryId } from './data/microGridData';

interface ParsedRoute {
  view: 'main' | 'workshop';
  workshopCategory: WorkshopCategoryId;
}

const VALID_WORKSHOP_CATEGORIES: WorkshopCategoryId[] = ['art', 'wallpapers', 'games', 'mods'];

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  if (clean.startsWith('workshop')) {
    const parts = clean.split('/');
    const maybeCat = parts[1] as WorkshopCategoryId | undefined;
    const workshopCategory =
      maybeCat && VALID_WORKSHOP_CATEGORIES.includes(maybeCat) ? maybeCat : 'art';
    return { view: 'workshop', workshopCategory };
  }
  return { view: 'main', workshopCategory: 'art' };
}

export default function App() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHashRoute(window.location.hash));
  const [transition, setTransition] = useState<RippleTransitionState | null>(null);
  const pendingHashRef = useRef<string | null>(null);
  const ignoreNextHashChangeRef = useRef(false);

  useEffect(() => {
    const onHashChange = () => {
      if (ignoreNextHashChangeRef.current) {
        ignoreNextHashChangeRef.current = false;
        return;
      }
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback(
    (targetHash: string, origin?: { x: number; y: number }) => {
      const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
      const nextParsed = parseHashRoute(normalized);

      // Cross-hub navigation triggers the prominent ripple-flip transition
      if (nextParsed.view !== route.view && !transition) {
        pendingHashRef.current = normalized;
        setTransition({
          id: Date.now(),
          originX: origin?.x ?? window.innerWidth / 2,
          originY: origin?.y ?? window.innerHeight / 2,
        });
        return;
      }

      if (window.location.hash !== normalized) {
        window.location.hash = normalized;
      } else {
        setRoute(nextParsed);
      }
    },
    [route.view, transition]
  );

  const handleMidpointSwap = useCallback(() => {
    const target = pendingHashRef.current;
    if (!target) return;
    pendingHashRef.current = null;
    if (window.location.hash !== target) {
      ignoreNextHashChangeRef.current = true;
      window.location.hash = target;
    }
    setRoute(parseHashRoute(target));
  }, []);

  const handleTransitionComplete = useCallback(() => {
    setTransition(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#050506] text-neutral-100">
      <MicroGridHub
        view={route.view}
        workshopCategory={route.workshopCategory}
        onNavigate={handleNavigate}
      />
      <RippleTransitionOverlay
        transition={transition}
        onMidpointSwap={handleMidpointSwap}
        onComplete={handleTransitionComplete}
      />
    </div>
  );
}
