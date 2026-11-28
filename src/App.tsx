import { useCallback, useEffect, useRef, useState } from 'react';
import { MicroGridHub } from './components/MicroGridHub';
import {
  loadWipeSettings,
  RippleTransitionOverlay,
  saveWipeSettings,
  type RippleTransitionState,
  type WipeSettings,
} from './components/RippleTransitionOverlay';
import { WipeLabView } from './components/WipeLabView';
import type { WorkshopCategoryId } from './data/microGridData';

interface ParsedRoute {
  view: 'main' | 'workshop' | 'wipe-lab';
  workshopCategory: WorkshopCategoryId;
}

const VALID_WORKSHOP_CATEGORIES: WorkshopCategoryId[] = ['art', 'wallpapers', 'games', 'mods'];

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  if (clean.startsWith('wipe-lab')) {
    return { view: 'wipe-lab', workshopCategory: 'art' };
  }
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
  const [wipeSettings, setWipeSettings] = useState<WipeSettings>(() => loadWipeSettings());
  const pendingMidpointRef = useRef<(() => void) | null>(null);
  const ignoreNextHashChangeRef = useRef(false);

  const handleUpdateWipeSettings = useCallback((next: WipeSettings) => {
    setWipeSettings(next);
    saveWipeSettings(next);
  }, []);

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

  const triggerWipe = useCallback(
    (origin: { x: number; y: number }, onMidpoint: () => void) => {
      if (transition) return;
      pendingMidpointRef.current = onMidpoint;
      setTransition({
        id: Date.now(),
        originX: origin.x,
        originY: origin.y,
      });
    },
    [transition]
  );

  const handleNavigate = useCallback(
    (targetHash: string, origin?: { x: number; y: number }) => {
      const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
      const nextParsed = parseHashRoute(normalized);

      if (nextParsed.view !== route.view && !transition) {
        triggerWipe(
          origin ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 },
          () => {
            if (window.location.hash !== normalized) {
              ignoreNextHashChangeRef.current = true;
              window.location.hash = normalized;
            }
            setRoute(nextParsed);
          }
        );
        return;
      }

      if (window.location.hash !== normalized) {
        window.location.hash = normalized;
      } else {
        setRoute(nextParsed);
      }
    },
    [route.view, transition, triggerWipe]
  );

  const handleMidpointSwap = useCallback(() => {
    const fn = pendingMidpointRef.current;
    pendingMidpointRef.current = null;
    fn?.();
  }, []);

  const handleTransitionComplete = useCallback(() => {
    setTransition(null);
  }, []);

  return (
    <div className="min-h-screen bg-[#050506] text-neutral-100">
      {route.view === 'wipe-lab' ? (
        <WipeLabView
          wipeSettings={wipeSettings}
          onUpdateWipeSettings={handleUpdateWipeSettings}
          onTriggerWipe={triggerWipe}
          onNavigate={handleNavigate}
        />
      ) : (
        <MicroGridHub
          view={route.view}
          workshopCategory={route.workshopCategory}
          onNavigate={handleNavigate}
        />
      )}
      <RippleTransitionOverlay
        transition={transition}
        settings={wipeSettings}
        onMidpointSwap={handleMidpointSwap}
        onComplete={handleTransitionComplete}
      />
    </div>
  );
}
