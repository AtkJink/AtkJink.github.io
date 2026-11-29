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
import { SUB_HUBS, type SubHubId } from './data/microGridData';

type AppView = 'main' | 'wipe-lab' | SubHubId;

interface ParsedRoute {
  view: AppView;
  subHubCategory: string;
}

const SUB_HUB_IDS = Object.keys(SUB_HUBS) as SubHubId[];

function isSubHubId(value: string): value is SubHubId {
  return SUB_HUB_IDS.includes(value as SubHubId);
}

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  if (!clean) {
    return { view: 'main', subHubCategory: '' };
  }
  const parts = clean.split('/');
  const head = parts[0];

  if (head === 'wipe-lab') {
    return { view: 'wipe-lab', subHubCategory: '' };
  }

  if (isSubHubId(head)) {
    const config = SUB_HUBS[head];
    const maybeCat = parts[1];
    const subHubCategory =
      maybeCat && maybeCat in config.categories ? maybeCat : config.defaultCategory;
    return { view: head, subHubCategory };
  }

  return { view: 'main', subHubCategory: '' };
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
    if (target.view === 'main') {
      return (
        <MicroGridHub
          key="main"
          view="main"
          expandedIds={mainExpandedIds}
          onExpandedIdsChange={interactive ? setMainExpandedIds : undefined}
          onNavigate={interactive ? handleNavigate : noop}
        />
      );
    }
    return (
      <MicroGridHub
        key={target.view}
        view="subhub"
        subHubId={target.view}
        subHubCategory={target.subHubCategory}
        onNavigate={interactive ? handleNavigate : noop}
      />
    );
  };

  const getLayerState = (viewName: AppView) => {
    const isIncoming = route.view === viewName;
    const isOutgoing = Boolean(transition && prevRoute?.view === viewName);
    const isActive = isIncoming && !transition;

    if (isIncoming) {
      return {
        isIncoming: true,
        isActive,
        className: 'fixed inset-0 z-10',
      };
    }
    if (isOutgoing) {
      return {
        isIncoming: false,
        isActive: false,
        className: 'fixed inset-0 z-0 pointer-events-none',
      };
    }
    return {
      isIncoming: false,
      isActive: false,
      className: 'fixed inset-0 -z-10 invisible pointer-events-none',
    };
  };

  const transientViews: ParsedRoute[] = [];
  if (route.view !== 'main') {
    transientViews.push(route);
  }
  if (transition && prevRoute && prevRoute.view !== 'main' && prevRoute.view !== route.view) {
    transientViews.push(prevRoute);
  }

  return (
    <div className="relative min-h-screen bg-[#050506] text-neutral-100 overflow-hidden">
      <div
        key="main"
        ref={route.view === 'main' ? revealRef : undefined}
        className={getLayerState('main').className}
      >
        {renderView({ view: 'main', subHubCategory: '' }, getLayerState('main').isActive)}
      </div>

      {transientViews.map((target) => {
        const layer = getLayerState(target.view);
        return (
          <div
            key={target.view}
            ref={layer.isIncoming ? revealRef : undefined}
            className={layer.className}
          >
            {renderView(target, layer.isActive)}
          </div>
        );
      })}

      <RippleTransitionOverlay
        transition={transition}
        revealRef={revealRef}
        settings={wipeSettings}
        onComplete={handleTransitionComplete}
      />
    </div>
  );
}
