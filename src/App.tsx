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
  const [prevRoute, setPrevRoute] = useState<ParsedRoute | null>(null);
  const [transition, setTransition] = useState<RippleTransitionState | null>(null);
  const [wipeSettings, setWipeSettings] = useState<WipeSettings>(() => loadWipeSettings());
  const [mainExpandedIds, setMainExpandedIds] = useState<string[]>([]);
  const revealRef = useRef<HTMLDivElement | null>(null);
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

  const handleNavigate = useCallback(
    (targetHash: string, origin?: { x: number; y: number }) => {
      const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
      const nextParsed = parseHashRoute(normalized);

      if (nextParsed.view !== route.view && !transition) {
        setPrevRoute(route);
        setRoute(nextParsed);
        if (window.location.hash !== normalized) {
          ignoreNextHashChangeRef.current = true;
          window.location.hash = normalized;
        }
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
    [route, transition]
  );

  const handleTransitionComplete = useCallback(() => {
    setTransition(null);
    setPrevRoute(null);
  }, []);

  const renderView = (target: ParsedRoute, interactive: boolean) => {
    const noop = () => {};
    if (target.view === 'wipe-lab') {
      return (
        <WipeLabView
          wipeSettings={wipeSettings}
          onUpdateWipeSettings={interactive ? handleUpdateWipeSettings : noop}
          onNavigate={interactive ? handleNavigate : noop}
        />
      );
    }
    return (
      <MicroGridHub
        key={target.view}
        view={target.view}
        workshopCategory={target.workshopCategory}
        expandedIds={target.view === 'main' ? mainExpandedIds : []}
        onExpandedIdsChange={
          target.view === 'main' && interactive ? setMainExpandedIds : undefined
        }
        onNavigate={interactive ? handleNavigate : noop}
      />
    );
  };

  const layers =
    transition && prevRoute
      ? [
          { target: prevRoute, isOutgoing: true },
          { target: route, isOutgoing: false },
        ]
      : [{ target: route, isOutgoing: false }];

  return (
    <div className="relative min-h-screen bg-[#050506] text-neutral-100 overflow-hidden">
      {layers.map(({ target, isOutgoing }) => (
        <div
          key={target.view}
          ref={isOutgoing ? undefined : revealRef}
          className={
            isOutgoing ? 'fixed inset-0 z-0 pointer-events-none' : 'fixed inset-0 z-10'
          }
        >
          {renderView(target, !isOutgoing && !transition)}
        </div>
      ))}

      <RippleTransitionOverlay
        transition={transition}
        revealRef={revealRef}
        settings={wipeSettings}
        onComplete={handleTransitionComplete}
      />
    </div>
  );
}
